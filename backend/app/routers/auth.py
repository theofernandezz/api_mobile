import base64
from datetime import datetime, timedelta, timezone

import bcrypt
import pyodbc
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from ..config import settings
from ..database import get_db
from ..schemas import (
    LoginBody,
    LoginResponse,
    MensajeResponse,
    MeResponse,
    RegistroEtapa1Body,
    RegistroEtapa1Response,
    RegistroEtapa2Body,
)
from ..services.multas import verificar_activo

router = APIRouter(prefix="/auth", tags=["auth"])
bearer = HTTPBearer()


def _hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def _verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())


def _create_jwt(persona_id: int, email: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_expire_minutes)
    return jwt.encode(
        {"sub": str(persona_id), "email": email, "exp": expire},
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
    )


def _get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
    db: pyodbc.Connection = Depends(get_db),
) -> dict:
    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
        )
    except JWTError:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")

    persona_id = int(payload["sub"])

    # Etapa 3 de incumplimiento: bloquea TODO, no solo pujar. Se chequea en cada
    # request autenticado, no solo en login, para que una cuenta ya bloqueada a
    # mitad de sesión no pueda seguir usando un token todavía vigente.
    verificar_activo(db, persona_id)

    cursor = db.cursor()
    cursor.execute(
        """
        SELECT p.identificador, p.nombre, p.documento, p.direccion, c.email, c.estado,
               CASE WHEN cl.identificador IS NULL THEN 0 ELSE 1 END,
               CASE WHEN d.identificador  IS NULL THEN 0 ELSE 1 END
        FROM   personas     p
        JOIN   credenciales c  ON c.persona_id = p.identificador
        LEFT JOIN clientes  cl ON cl.identificador = p.identificador
        LEFT JOIN duenios   d  ON d.identificador  = p.identificador
        WHERE  p.identificador = ?
        """,
        persona_id,
    )
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="Usuario no encontrado")

    cursor.execute("SELECT COALESCE(SUM(importe), 0) FROM multas WHERE cliente = ? AND pagada = 0", persona_id)
    monto_multas_pendientes = float(cursor.fetchone()[0])

    return {
        "persona_id": row[0],
        "nombre": row[1],
        "documento": row[2],
        "direccion": row[3],
        "email": row[4],
        "estado_credencial": row[5],
        "es_cliente": bool(row[6]),
        "es_duenio": bool(row[7]),
        "monto_multas_pendientes": monto_multas_pendientes,
    }


@router.post("/registro/etapa1", response_model=RegistroEtapa1Response, status_code=201)
def registro_etapa1(body: RegistroEtapa1Body, db: pyodbc.Connection = Depends(get_db)):
    cursor = db.cursor()

    cursor.execute("SELECT 1 FROM personas WHERE documento = ?", body.documento)
    if cursor.fetchone():
        raise HTTPException(status_code=409, detail="Documento ya registrado")

    cursor.execute("SELECT 1 FROM credenciales WHERE email = ?", body.email)
    if cursor.fetchone():
        raise HTTPException(status_code=409, detail="Email ya registrado")

    cursor.execute(
        """
        INSERT INTO personas (documento, nombre, direccion, estado)
        OUTPUT INSERTED.identificador
        VALUES (?, ?, ?, 'activo')
        """,
        body.documento, body.nombre, body.direccion,
    )
    persona_id: int = cursor.fetchone()[0]

    # password_hash NOT NULL en el esquema → placeholder vacío hasta etapa 2
    cursor.execute(
        "INSERT INTO credenciales (persona_id, email, password_hash, estado) VALUES (?, ?, '', 'pendiente')",
        persona_id, body.email,
    )

    if body.foto_frontal and body.foto_dorso:
        try:
            foto_frontal_bytes = base64.b64decode(body.foto_frontal)
            foto_dorso_bytes = base64.b64decode(body.foto_dorso)
        except Exception:
            raise HTTPException(status_code=422, detail="Formato de foto inválido")

        cursor.execute(
            "INSERT INTO fotos_dni (persona_id, tipo, foto) VALUES (?, 'frontal', ?)",
            persona_id, foto_frontal_bytes,
        )
        cursor.execute(
            "INSERT INTO fotos_dni (persona_id, tipo, foto) VALUES (?, 'dorso', ?)",
            persona_id, foto_dorso_bytes,
        )

    if body.pais_id is not None:
        cursor.execute(
            "INSERT INTO solicitudes_registro (persona_id, pais_id) VALUES (?, ?)",
            persona_id, body.pais_id,
        )

    db.commit()
    return RegistroEtapa1Response(persona_id=persona_id, email=body.email, estado="pendiente")


@router.post("/registro/etapa2", response_model=MensajeResponse)
def registro_etapa2(body: RegistroEtapa2Body, db: pyodbc.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT estado FROM credenciales WHERE email = ?", body.email)
    row = cursor.fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Email no encontrado")

    if row[0] != "aprobado":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="VERIFICATION_PENDING")

    cursor.execute(
        "UPDATE credenciales SET password_hash = ? WHERE email = ?",
        _hash_password(body.nueva_password), body.email,
    )
    db.commit()
    return MensajeResponse(mensaje="Contraseña establecida correctamente")


@router.post("/login", response_model=LoginResponse)
def login(body: LoginBody, db: pyodbc.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute(
        "SELECT persona_id, password_hash, estado FROM credenciales WHERE email = ?",
        body.email,
    )
    row = cursor.fetchone()

    if not row:
        raise HTTPException(status_code=401, detail="Credenciales inválidas")

    persona_id, password_hash, estado = row[0], row[1], row[2]

    if estado == "pendiente":
        raise HTTPException(status_code=403, detail="VERIFICATION_PENDING")
    if estado == "rechazado":
        raise HTTPException(status_code=403, detail="Cuenta rechazada")
    if not _verify_password(body.password, password_hash):
        raise HTTPException(status_code=401, detail="Credenciales inválidas")

    verificar_activo(db, persona_id)

    return LoginResponse(access_token=_create_jwt(persona_id, body.email))


@router.get("/me", response_model=MeResponse)
def me(current_user: dict = Depends(_get_current_user)):
    return MeResponse(**current_user)
