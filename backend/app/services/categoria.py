import pyodbc

NIVEL_A_CATEGORIA = {1: "comun", 2: "especial", 3: "plata", 4: "oro", 5: "platino"}


def recalcular_categoria(db: pyodbc.Connection, cliente_id: int) -> None:
    """
    La categoría no es estática: sube con la diversidad de medios de pago
    verificados y con la actividad real en subastas (compras ganadas). Es
    monotónica, solo sube, nunca baja.
    """
    cursor = db.cursor()
    cursor.execute(
        "SELECT COUNT(DISTINCT tipo) FROM mediosDePago WHERE cliente = ? AND estado = 'verificado'",
        cliente_id,
    )
    diversidad = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM registroDeSubasta WHERE cliente = ?", cliente_id)
    ganadas = cursor.fetchone()[0]

    nivel = 1
    if diversidad >= 2:
        nivel += 1
    if diversidad >= 3:
        nivel += 1
    if ganadas >= 1:
        nivel += 1
    if ganadas >= 3:
        nivel += 1
    nivel = min(nivel, 5)

    cursor.execute(
        "UPDATE clientes SET categoria = ? WHERE identificador = ? AND categoria != ?",
        NIVEL_A_CATEGORIA[nivel], cliente_id, NIVEL_A_CATEGORIA[nivel],
    )
    db.commit()
