import base64

import pyodbc
from fastapi import APIRouter, Depends, HTTPException

from ..constants import JERARQUIA_CATEGORIA
from ..database import get_db
from ..schemas import (
    AsistenteResponse,
    ItemCatalogoResponse,
    ItemDetalleResponse,
    SubastaCreateBody,
    SubastaResponse,
)
from .auth import _get_current_user

router = APIRouter(tags=["subastas"])


def _get_categoria_cliente(cursor: pyodbc.Cursor, persona_id: int) -> str:
    cursor.execute("SELECT categoria FROM clientes WHERE identificador = ?", persona_id)
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=403, detail="Usuario sin rol de cliente verificado")
    return row[0]


@router.post("/subastas", response_model=SubastaResponse, status_code=201)
def crear_subasta(
    body: SubastaCreateBody,
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    cursor.execute("SELECT 1 FROM duenios WHERE identificador = ?", current_user["persona_id"])
    if not cursor.fetchone():
        raise HTTPException(status_code=403, detail="Usuario sin rol de dueño verificado")

    cursor.execute(
        """
        INSERT INTO subastas (fecha, hora, estado, ubicacion, categoria)
        OUTPUT INSERTED.identificador
        VALUES (?, ?, 'abierta', ?, ?)
        """,
        body.fecha, body.hora, body.ubicacion, body.categoria,
    )
    subasta_id = cursor.fetchone()[0]
    db.commit()

    return SubastaResponse(
        identificador=subasta_id,
        fecha=body.fecha,
        hora=body.hora,
        estado="abierta",
        ubicacion=body.ubicacion,
        categoria=body.categoria,
    )


@router.get("/subastas", response_model=list[SubastaResponse])
def listar_subastas(
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    categoria_cliente = _get_categoria_cliente(cursor, current_user["persona_id"])
    rango_cliente = JERARQUIA_CATEGORIA[categoria_cliente]

    cursor.execute(
        """
        SELECT identificador, fecha, hora, estado, ubicacion, categoria
        FROM   subastas
        WHERE  estado = 'abierta'
        """
    )
    subastas = [
        SubastaResponse(
            identificador=row[0],
            fecha=row[1],
            hora=row[2],
            estado=row[3],
            ubicacion=row[4],
            categoria=row[5],
        )
        for row in cursor.fetchall()
        if JERARQUIA_CATEGORIA[row[5]] <= rango_cliente
    ]
    return subastas


@router.post("/subastas/{subasta_id}/inscribirme", response_model=AsistenteResponse)
def inscribirme(
    subasta_id: int,
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    categoria_cliente = _get_categoria_cliente(cursor, current_user["persona_id"])
    rango_cliente = JERARQUIA_CATEGORIA[categoria_cliente]

    cursor.execute("SELECT categoria, estado FROM subastas WHERE identificador = ?", subasta_id)
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Subasta no encontrada")
    categoria_subasta, estado = row
    if JERARQUIA_CATEGORIA[categoria_subasta] > rango_cliente:
        raise HTTPException(status_code=403, detail="Tu categoría no permite inscribirte a esta subasta")
    if estado != "abierta":
        raise HTTPException(status_code=400, detail="La subasta no está abierta")

    cursor.execute(
        "SELECT identificador, numeroPostor FROM asistentes WHERE cliente = ? AND subasta = ?",
        current_user["persona_id"], subasta_id,
    )
    existente = cursor.fetchone()
    if existente:
        return AsistenteResponse(identificador=existente[0], numeroPostor=existente[1])

    # Mismo criterio de locking que en pujos.py: serializa inscripciones concurrentes
    # sobre la misma subasta para que dos clientes no calculen el mismo numeroPostor.
    cursor.execute(
        "SELECT COALESCE(MAX(numeroPostor), 0) + 1 FROM asistentes WITH (UPDLOCK, HOLDLOCK) WHERE subasta = ?",
        subasta_id,
    )
    numero_postor = cursor.fetchone()[0]

    cursor.execute(
        """
        INSERT INTO asistentes (numeroPostor, cliente, subasta)
        OUTPUT INSERTED.identificador, INSERTED.numeroPostor
        VALUES (?, ?, ?)
        """,
        numero_postor, current_user["persona_id"], subasta_id,
    )
    row = cursor.fetchone()
    db.commit()
    return AsistenteResponse(identificador=row[0], numeroPostor=row[1])


@router.get("/subastas/{subasta_id}/catalogo", response_model=list[ItemCatalogoResponse])
def catalogo_subasta(
    subasta_id: int,
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    categoria_cliente = _get_categoria_cliente(cursor, current_user["persona_id"])
    rango_cliente = JERARQUIA_CATEGORIA[categoria_cliente]

    cursor.execute("SELECT categoria FROM subastas WHERE identificador = ?", subasta_id)
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Subasta no encontrada")
    if JERARQUIA_CATEGORIA[row[0]] > rango_cliente:
        raise HTTPException(status_code=403, detail="Tu categoría no permite ver esta subasta")

    cursor.execute(
        """
        SELECT ic.identificador, ic.producto, p.descripcionCompleta, p.descripcionCatalogo,
               ic.precioBase, ic.comision, ic.subastado
        FROM   itemsCatalogo ic
        JOIN   catalogos     c ON c.identificador = ic.catalogo
        JOIN   productos     p ON p.identificador = ic.producto
        WHERE  c.subasta = ?
        """,
        subasta_id,
    )
    return [
        ItemCatalogoResponse(
            identificador=r[0],
            producto=r[1],
            descripcionCompleta=r[2],
            descripcionCatalogo=r[3],
            precioBase=float(r[4]),
            comision=float(r[5]),
            subastado=r[6],
        )
        for r in cursor.fetchall()
    ]


@router.get("/items/{item_id}", response_model=ItemDetalleResponse)
def detalle_item(
    item_id: int,
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    categoria_cliente = _get_categoria_cliente(cursor, current_user["persona_id"])
    rango_cliente = JERARQUIA_CATEGORIA[categoria_cliente]

    cursor.execute(
        """
        SELECT ic.identificador, ic.producto, p.descripcionCompleta, p.descripcionCatalogo,
               ic.precioBase, ic.comision, ic.subastado, per.nombre, s.categoria
        FROM   itemsCatalogo ic
        JOIN   productos     p   ON p.identificador = ic.producto
        JOIN   personas      per ON per.identificador = p.duenio
        JOIN   catalogos     c   ON c.identificador = ic.catalogo
        JOIN   subastas      s   ON s.identificador = c.subasta
        WHERE  ic.identificador = ?
        """,
        item_id,
    )
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Item no encontrado")
    if JERARQUIA_CATEGORIA[row[8]] > rango_cliente:
        raise HTTPException(status_code=403, detail="Tu categoría no permite ver este item")

    cursor.execute("SELECT foto FROM fotos WHERE producto = ?", row[1])
    fotos = [base64.b64encode(r[0]).decode() for r in cursor.fetchall()]

    cursor.execute("SELECT MAX(importe) FROM pujos WHERE item = ?", item_id)
    mejor_oferta = cursor.fetchone()[0]

    return ItemDetalleResponse(
        identificador=row[0],
        producto=row[1],
        descripcionCompleta=row[2],
        descripcionCatalogo=row[3],
        precioBase=float(row[4]),
        comision=float(row[5]),
        subastado=row[6],
        duenio_nombre=row[7],
        fotos=fotos,
        mejor_oferta=float(mejor_oferta) if mejor_oferta is not None else None,
    )
