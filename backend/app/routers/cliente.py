import pyodbc
from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..schemas import MedioPagoCreateBody, MedioPagoResponse, MedioPagoVerificarBody
from ..services.categoria import recalcular_categoria
from .auth import _get_current_user

router = APIRouter(tags=["cliente"])


def _fila_a_medio_pago(row) -> MedioPagoResponse:
    return MedioPagoResponse(
        identificador=row[0],
        tipo=row[1],
        moneda=row[2],
        datos_ficticios=row[3],
        monto_garantia=float(row[4]) if row[4] is not None else None,
        estado=row[5],
        motivo_rechazo=row[6],
    )


@router.get("/cliente/medios-pago", response_model=list[MedioPagoResponse])
def listar_medios_pago(
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    cursor.execute(
        """
        SELECT identificador, tipo, moneda, datosFicticios, montoGarantia, estado, motivoRechazo
        FROM   mediosDePago
        WHERE  cliente = ?
        """,
        current_user["persona_id"],
    )
    return [_fila_a_medio_pago(row) for row in cursor.fetchall()]


@router.post("/cliente/medios-pago", response_model=MedioPagoResponse, status_code=201)
def crear_medio_pago(
    body: MedioPagoCreateBody,
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    cursor.execute(
        """
        INSERT INTO mediosDePago (cliente, tipo, moneda, datosFicticios, montoGarantia)
        OUTPUT INSERTED.identificador, INSERTED.tipo, INSERTED.moneda, INSERTED.datosFicticios,
               INSERTED.montoGarantia, INSERTED.estado, INSERTED.motivoRechazo
        VALUES (?, ?, ?, ?, ?)
        """,
        current_user["persona_id"], body.tipo, body.moneda, body.datos_ficticios, body.monto_garantia,
    )
    row = cursor.fetchone()
    db.commit()
    return _fila_a_medio_pago(row)


@router.patch("/medios-pago/{medio_pago_id}/verificar", response_model=MedioPagoResponse)
def verificar_medio_pago(
    medio_pago_id: int,
    body: MedioPagoVerificarBody,
    db: pyodbc.Connection = Depends(get_db),
):
    """Acción de empresa (sin auth real, mismo criterio que revisar_producto): aprueba
    o rechaza un medio de pago cargado por un cliente. Sin esto no sirve para pujar."""
    cursor = db.cursor()
    cursor.execute("SELECT cliente FROM mediosDePago WHERE identificador = ?", medio_pago_id)
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Medio de pago no encontrado")
    cliente_id = row[0]

    estado = "verificado" if body.verificado else "rechazado"
    cursor.execute(
        """
        UPDATE mediosDePago
        SET    estado = ?, motivoRechazo = ?
        OUTPUT INSERTED.identificador, INSERTED.tipo, INSERTED.moneda, INSERTED.datosFicticios,
               INSERTED.montoGarantia, INSERTED.estado, INSERTED.motivoRechazo
        WHERE  identificador = ?
        """,
        estado, body.motivo_rechazo, medio_pago_id,
    )
    medio_row = cursor.fetchone()
    db.commit()

    if body.verificado:
        recalcular_categoria(db, cliente_id)

    return _fila_a_medio_pago(medio_row)
