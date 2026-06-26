import pyodbc

from .categoria import recalcular_categoria


def cerrar_item_si_corresponde(db: pyodbc.Connection, item_id: int) -> None:
    """
    Si el item ya cerró (pasó item_cierre.cierre) y todavía no se procesó:
    marca la puja ganadora, cierra el item y registra la venta en registroDeSubasta.
    Si nadie pujó, solo cierra el item sin venta. Es idempotente y se puede llamar
    en cualquier lectura del item sin necesidad de un cron job en segundo plano.
    """
    cursor = db.cursor()
    cursor.execute(
        """
        SELECT ic.subastado, ic.precioBase, ic.comision, ic.producto, c.subasta,
               p.duenio, ice.cierre
        FROM   itemsCatalogo ic WITH (UPDLOCK, HOLDLOCK)
        JOIN   catalogos     c  ON c.identificador = ic.catalogo
        JOIN   productos     p  ON p.identificador = ic.producto
        LEFT JOIN item_cierre ice ON ice.item = ic.identificador
        WHERE  ic.identificador = ?
        """,
        item_id,
    )
    row = cursor.fetchone()
    if not row:
        return

    subastado, precio_base, comision, producto_id, subasta_id, duenio_id, cierre = row
    if subastado == "si" or cierre is None:
        return

    cursor.execute("SELECT GETDATE()")
    ahora = cursor.fetchone()[0]
    if ahora < cierre:
        return

    cursor.execute(
        "SELECT po.identificador, po.importe, a.cliente FROM pujos po JOIN asistentes a ON a.identificador = po.asistente WHERE po.item = ? ORDER BY po.importe DESC",
        item_id,
    )
    mejor = cursor.fetchone()

    cliente_ganador = None
    if mejor:
        puja_id, importe, cliente_id = mejor
        cliente_ganador = cliente_id
        cursor.execute("UPDATE pujos SET ganador = 'si' WHERE identificador = ?", puja_id)
        cursor.execute(
            """
            INSERT INTO registroDeSubasta (subasta, duenio, producto, cliente, importe, comision)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            subasta_id, duenio_id, producto_id, cliente_id, importe, comision,
        )

    cursor.execute("UPDATE itemsCatalogo SET subastado = 'si' WHERE identificador = ?", item_id)
    db.commit()

    if cliente_ganador is not None:
        recalcular_categoria(db, cliente_ganador)
