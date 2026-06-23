from decimal import Decimal

import pyodbc
from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..schemas import MiPujaResponse, PujaCreateBody, PujaResponse
from .auth import _get_current_user

router = APIRouter(tags=["pujos"])

INCREMENTO_MINIMO = Decimal("1.01")
INCREMENTO_MAXIMO = Decimal("1.20")


@router.get("/pujos/mias", response_model=list[MiPujaResponse])
def mis_pujas(
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    cursor.execute(
        """
        SELECT po.identificador, po.item, p.descripcionCompleta, s.identificador,
               s.categoria, s.fecha, po.importe, ic.subastado,
               (SELECT MAX(importe) FROM pujos WHERE item = po.item) AS mejorOferta
        FROM   pujos         po
        JOIN   asistentes    a  ON a.identificador = po.asistente
        JOIN   itemsCatalogo ic ON ic.identificador = po.item
        JOIN   productos     p  ON p.identificador = ic.producto
        JOIN   catalogos     c  ON c.identificador = ic.catalogo
        JOIN   subastas      s  ON s.identificador = c.subasta
        WHERE  a.cliente = ?
        ORDER BY po.identificador DESC
        """,
        current_user["persona_id"],
    )

    resultado = []
    for row in cursor.fetchall():
        identificador, item, descripcion, subasta_id, categoria, fecha, importe, subastado, mejor_oferta = row
        if subastado == "si":
            estado = "finalizada"
        elif float(importe) >= float(mejor_oferta):
            estado = "ganando"
        else:
            estado = "superada"

        resultado.append(
            MiPujaResponse(
                identificador=identificador,
                item=item,
                descripcionProducto=descripcion,
                subasta_id=subasta_id,
                categoria_subasta=categoria,
                fecha_subasta=fecha,
                importe=float(importe),
                estado=estado,
            )
        )
    return resultado


@router.post("/pujos", response_model=PujaResponse, status_code=201)
def crear_puja(
    body: PujaCreateBody,
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()

    cursor.execute("SELECT cliente, subasta FROM asistentes WHERE identificador = ?", body.asistente)
    asistente_row = cursor.fetchone()
    if not asistente_row:
        raise HTTPException(status_code=404, detail="Asistente no encontrado")
    if asistente_row[0] != current_user["persona_id"]:
        raise HTTPException(status_code=403, detail="El asistente no pertenece al usuario autenticado")
    subasta_asistente = asistente_row[1]

    # WITH (UPDLOCK, HOLDLOCK) serializa cualquier otra puja concurrente sobre este mismo item:
    # la siguiente transacción que intente pujar sobre el mismo item espera a que esta termine
    # (commit o rollback) antes de poder leer/escribir, evitando que dos pujas casi simultáneas
    # se validen contra la misma "mejor oferta" desactualizada.
    cursor.execute(
        """
        SELECT ic.precioBase, ic.subastado, c.subasta
        FROM   itemsCatalogo ic WITH (UPDLOCK, HOLDLOCK)
        JOIN   catalogos     c ON c.identificador = ic.catalogo
        WHERE  ic.identificador = ?
        """,
        body.item,
    )
    item_row = cursor.fetchone()
    if not item_row:
        raise HTTPException(status_code=404, detail="Item no encontrado")
    precio_base, subastado, subasta_item = item_row

    if subastado == "si":
        raise HTTPException(status_code=409, detail="El item ya fue subastado")
    if subasta_item != subasta_asistente:
        raise HTTPException(status_code=403, detail="El asistente no está inscripto en la subasta de este item")

    cursor.execute("SELECT MAX(importe) FROM pujos WHERE item = ?", body.item)
    mejor_oferta = cursor.fetchone()[0]
    base = mejor_oferta if mejor_oferta is not None else precio_base

    importe = Decimal(str(body.importe))
    minimo = (base * INCREMENTO_MINIMO).quantize(Decimal("0.01"))
    maximo = (base * INCREMENTO_MAXIMO).quantize(Decimal("0.01"))

    if not (minimo <= importe <= maximo):
        raise HTTPException(
            status_code=422,
            detail=f"El importe debe estar entre {minimo} y {maximo} (oferta base actual: {base})",
        )

    cursor.execute(
        """
        INSERT INTO pujos (asistente, item, importe)
        OUTPUT INSERTED.identificador, INSERTED.ganador
        VALUES (?, ?, ?)
        """,
        body.asistente, body.item, importe,
    )
    nuevo_id, ganador = cursor.fetchone()
    db.commit()

    return PujaResponse(
        identificador=nuevo_id,
        asistente=body.asistente,
        item=body.item,
        importe=body.importe,
        ganador=ganador,
    )
