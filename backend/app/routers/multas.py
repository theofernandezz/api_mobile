import pyodbc
from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..schemas import MultaResponse
from ..services.multas import PORCENTAJE_MULTA, HORAS_LIMITE_PAGO
from .auth import _get_current_user

router = APIRouter(tags=["multas"])


@router.post("/registro-subasta/{registro_id}/marcar-incumplimiento", response_model=MultaResponse, status_code=201)
def marcar_incumplimiento(registro_id: int, db: pyodbc.Connection = Depends(get_db)):
    """
    No hay pasarela de pago real: este endpoint simula lo que en producción
    dispararía un timeout de pago no recibido sobre una venta ya registrada.
    """
    cursor = db.cursor()
    cursor.execute("SELECT cliente, importe FROM registroDeSubasta WHERE identificador = ?", registro_id)
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Registro de subasta no encontrado")
    cliente_id, importe = row

    cursor.execute("SELECT 1 FROM multas WHERE registroSubasta = ?", registro_id)
    if cursor.fetchone():
        raise HTTPException(status_code=409, detail="Ya existe una multa para esta venta")

    importe_multa = round(float(importe) * PORCENTAJE_MULTA, 2)
    cursor.execute(
        f"""
        INSERT INTO multas (registroSubasta, cliente, importe, fechaLimite)
        OUTPUT INSERTED.identificador, INSERTED.fechaGenerada, INSERTED.fechaLimite, INSERTED.pagada
        VALUES (?, ?, ?, DATEADD(HOUR, {HORAS_LIMITE_PAGO}, GETDATE()))
        """,
        registro_id, cliente_id, importe_multa,
    )
    multa_row = cursor.fetchone()
    db.commit()

    return MultaResponse(
        identificador=multa_row[0],
        registro_subasta_id=registro_id,
        importe=importe_multa,
        fecha_generada=multa_row[1],
        fecha_limite=multa_row[2],
        pagada=bool(multa_row[3]),
    )


@router.get("/multas/mias", response_model=list[MultaResponse])
def mis_multas(
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    cursor.execute(
        """
        SELECT m.identificador, m.registroSubasta, m.importe, m.fechaGenerada, m.fechaLimite,
               m.pagada, p.descripcionCompleta
        FROM   multas             m
        JOIN   registroDeSubasta rds ON rds.identificador = m.registroSubasta
        JOIN   productos          p  ON p.identificador = rds.producto
        WHERE  m.cliente = ?
        ORDER BY m.identificador DESC
        """,
        current_user["persona_id"],
    )
    return [
        MultaResponse(
            identificador=r[0],
            registro_subasta_id=r[1],
            importe=float(r[2]),
            fecha_generada=r[3],
            fecha_limite=r[4],
            pagada=bool(r[5]),
            descripcionProducto=r[6],
        )
        for r in cursor.fetchall()
    ]


@router.post("/multas/{multa_id}/pagar", response_model=MultaResponse)
def pagar_multa(
    multa_id: int,
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    cursor.execute("SELECT cliente, registroSubasta FROM multas WHERE identificador = ?", multa_id)
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Multa no encontrada")
    if row[0] != current_user["persona_id"]:
        raise HTTPException(status_code=403, detail="Esta multa no pertenece al usuario autenticado")

    cursor.execute(
        """
        UPDATE multas SET pagada = 1
        OUTPUT INSERTED.identificador, INSERTED.registroSubasta, INSERTED.importe,
               INSERTED.fechaGenerada, INSERTED.fechaLimite, INSERTED.pagada
        WHERE  identificador = ?
        """,
        multa_id,
    )
    multa_row = cursor.fetchone()
    db.commit()

    return MultaResponse(
        identificador=multa_row[0],
        registro_subasta_id=multa_row[1],
        importe=float(multa_row[2]),
        fecha_generada=multa_row[3],
        fecha_limite=multa_row[4],
        pagada=bool(multa_row[5]),
    )
