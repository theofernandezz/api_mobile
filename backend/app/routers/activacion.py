import secrets
from datetime import datetime, timedelta

import pyodbc
from fastapi import APIRouter, Depends, HTTPException

from ..config import settings
from ..database import get_db
from ..routers.auth import _hash_password
from ..schemas import ActivarBody, ActivarValidateResponse, AprobarBody, AprobarResponse, MensajeResponse
from ..services.email import send_activation_email

router = APIRouter(tags=["activacion"])


def _get_verificador_id(cursor: pyodbc.Cursor) -> int:
    """Id del empleado placeholder que representa al servicio externo de verificación."""
    cursor.execute(
        """
        SELECT e.identificador
        FROM   empleados e
        JOIN   personas  p ON p.identificador = e.identificador
        WHERE  p.documento = 'SYSTEM-VERIFICADOR'
        """
    )
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=500, detail="Verificador automático no configurado")
    return row[0]


@router.post("/admin/aprobar", response_model=AprobarResponse)
def aprobar_usuario(body: AprobarBody, db: pyodbc.Connection = Depends(get_db)):
    cursor = db.cursor()

    cursor.execute(
        """
        SELECT p.nombre, c.persona_id, c.estado
        FROM   credenciales c
        JOIN   personas     p ON p.identificador = c.persona_id
        WHERE  c.email = ?
        """,
        body.email,
    )
    row = cursor.fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Email no encontrado")

    nombre, persona_id, estado = row[0], row[1], row[2]

    if estado != "pendiente":
        raise HTTPException(status_code=400, detail=f"El usuario ya está en estado: {estado}")

    cursor.execute("UPDATE credenciales SET estado = 'aprobado' WHERE email = ?", body.email)

    # Todo usuario aprobado es, a la vez, cliente (puede pujar) y dueño (puede subir productos).
    cursor.execute("SELECT pais_id FROM solicitudes_registro WHERE persona_id = ?", persona_id)
    sol_row = cursor.fetchone()
    pais_id = sol_row[0] if sol_row else None

    verificador_id = _get_verificador_id(cursor)

    cursor.execute(
        """
        INSERT INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
        VALUES (?, ?, 'si', 'comun', ?)
        """,
        persona_id, pais_id, verificador_id,
    )
    cursor.execute(
        """
        INSERT INTO duenios (identificador, numeroPais, [verificaciónFinanciera], [verificaciónJudicial], verificador)
        VALUES (?, ?, 'si', 'si', ?)
        """,
        persona_id, pais_id, verificador_id,
    )

    token = secrets.token_urlsafe(32)
    expira = datetime.utcnow() + timedelta(hours=24)

    cursor.execute(
        "INSERT INTO tokens_activacion (persona_id, token, usado, expira) VALUES (?, ?, 0, ?)",
        persona_id, token, expira,
    )

    db.commit()

    link = f"{settings.frontend_url}/activar/{token}"
    send_activation_email(body.email, nombre, link)

    return AprobarResponse(mensaje=f"Usuario aprobado. Email enviado a {body.email}.", token=token)


@router.get("/auth/activar/{token}", response_model=ActivarValidateResponse)
def validar_token(token: str, db: pyodbc.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute(
        """
        SELECT ta.persona_id, c.email, ta.expira, ta.usado
        FROM   tokens_activacion ta
        JOIN   credenciales      c  ON c.persona_id = ta.persona_id
        WHERE  ta.token = ?
        """,
        token,
    )
    row = cursor.fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Token inválido")

    persona_id, email, expira, usado = row[0], row[1], row[2], row[3]

    if usado:
        raise HTTPException(status_code=400, detail="TOKEN_USED")
    if datetime.utcnow() > expira:
        raise HTTPException(status_code=400, detail="TOKEN_EXPIRED")

    return ActivarValidateResponse(email=email, persona_id=persona_id)


@router.post("/auth/activar/{token}", response_model=MensajeResponse)
def activar_cuenta(token: str, body: ActivarBody, db: pyodbc.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute(
        """
        SELECT ta.persona_id, ta.expira, ta.usado
        FROM   tokens_activacion ta
        WHERE  ta.token = ?
        """,
        token,
    )
    row = cursor.fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Token inválido")

    persona_id, expira, usado = row[0], row[1], row[2]

    if usado:
        raise HTTPException(status_code=400, detail="TOKEN_USED")
    if datetime.utcnow() > expira:
        raise HTTPException(status_code=400, detail="TOKEN_EXPIRED")

    cursor.execute(
        "UPDATE credenciales SET password_hash = ? WHERE persona_id = ?",
        _hash_password(body.nueva_password), persona_id,
    )
    cursor.execute("UPDATE tokens_activacion SET usado = 1 WHERE token = ?", token)

    db.commit()

    return MensajeResponse(mensaje="Contraseña creada. Ya podés iniciar sesión.")
