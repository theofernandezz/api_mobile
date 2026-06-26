import pyodbc
from fastapi import HTTPException

PORCENTAJE_MULTA = 0.10
HORAS_LIMITE_PAGO = 72

# Typo real del esquema de cátedra (CHECK en personas.estado dice 'incativo', no
# 'inactivo'). Como el esquema es intocable, hay que usar el valor exacto.
ESTADO_BLOQUEADO = "incativo"


def escalar_si_corresponde(db: pyodbc.Connection, cliente_id: int) -> None:
    """
    Etapa 1 -> Etapa 3: si pasaron las 72hs sin pagar la multa, bloquea la cuenta
    por completo. La etapa 2 (derivación judicial) queda fuera del alcance de la
    app por consigna explícita, así que no hay nada intermedio que modelar: se
    pasa directo de "debe una multa" a "cuenta bloqueada".
    """
    cursor = db.cursor()
    cursor.execute(
        """
        UPDATE personas SET estado = ?
        WHERE identificador = ?
              AND EXISTS (
                  SELECT 1 FROM multas
                  WHERE cliente = ? AND pagada = 0 AND fechaLimite < GETDATE()
              )
        """,
        ESTADO_BLOQUEADO, cliente_id, cliente_id,
    )
    db.commit()


def verificar_activo(db: pyodbc.Connection, persona_id: int) -> None:
    """Etapa 3: bloqueo total. Se llama en login y en cada request autenticado
    (vía _get_current_user), no solo al pujar — "no puede hacer nada"."""
    escalar_si_corresponde(db, persona_id)
    cursor = db.cursor()
    cursor.execute("SELECT estado FROM personas WHERE identificador = ?", persona_id)
    row = cursor.fetchone()
    if row and row[0] == ESTADO_BLOQUEADO:
        raise HTTPException(
            status_code=403,
            detail="Tu cuenta está bloqueada por incumplimiento de pago. No podés acceder a ningún servicio de la app.",
        )


def verificar_sin_multas_pendientes(db: pyodbc.Connection, cliente_id: int) -> None:
    """Etapa 1: mientras deba una multa, no puede participar en ninguna subasta
    (aunque su cuenta no esté bloqueada del todo)."""
    cursor = db.cursor()
    cursor.execute("SELECT COUNT(*) FROM multas WHERE cliente = ? AND pagada = 0", cliente_id)
    if cursor.fetchone()[0] > 0:
        raise HTTPException(
            status_code=403,
            detail="Tenés una multa pendiente de pago. No podés participar en subastas hasta abonarla.",
        )
