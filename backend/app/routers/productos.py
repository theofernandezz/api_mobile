import pyodbc
from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..schemas import (
    AsignarSubastaBody,
    AsignarSubastaResponse,
    AsignarUbicacionSeguroBody,
    AsignarUbicacionSeguroResponse,
    ProductoRevisarBody,
    ProductoRevisarResponse,
    SectorResponse,
)
from ..services.cierre import cerrar_item_si_corresponde

router = APIRouter(tags=["productos"])


@router.get("/sectores", response_model=list[SectorResponse])
def listar_sectores(db: pyodbc.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT identificador, nombreSector, codigoSector FROM sectores ORDER BY nombreSector")
    return [
        SectorResponse(identificador=row[0], nombreSector=row[1], codigoSector=row[2])
        for row in cursor.fetchall()
    ]


def _get_system_verificador_id(cursor: pyodbc.Cursor) -> int:
    cursor.execute(
        """
        SELECT e.identificador FROM empleados e
        JOIN   personas p ON p.identificador = e.identificador
        WHERE  p.documento = 'SYSTEM-VERIFICADOR'
        """
    )
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=500, detail="Empleado verificador no configurado")
    return row[0]


@router.patch("/productos/{producto_id}/revisar", response_model=ProductoRevisarResponse)
def revisar_producto(
    producto_id: int,
    body: ProductoRevisarBody,
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    cursor.execute("SELECT 1 FROM productos WHERE identificador = ?", producto_id)
    if not cursor.fetchone():
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    disponible = "si" if body.aprobado else "no"

    cursor.execute(
        """
        UPDATE productos
        SET    disponible = ?,
               descripcionCatalogo = COALESCE(?, descripcionCatalogo)
        OUTPUT INSERTED.identificador, INSERTED.disponible, INSERTED.descripcionCatalogo
        WHERE  identificador = ?
        """,
        disponible, body.descripcion_catalogo, producto_id,
    )
    row = cursor.fetchone()

    cursor.execute("DELETE FROM revisiones_producto WHERE producto = ?", producto_id)
    cursor.execute(
        "INSERT INTO revisiones_producto (producto, aprobado, motivoRechazo) VALUES (?, ?, ?)",
        producto_id, body.aprobado, body.motivo_rechazo,
    )
    db.commit()

    return ProductoRevisarResponse(
        identificador=row[0],
        disponible=row[1],
        descripcionCatalogo=row[2],
    )


@router.post("/productos/{producto_id}/asignar-subasta", response_model=AsignarSubastaResponse, status_code=201)
def asignar_subasta(
    producto_id: int,
    body: AsignarSubastaBody,
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()

    cursor.execute("SELECT disponible, duenio FROM productos WHERE identificador = ?", producto_id)
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    if row[0] != "si":
        raise HTTPException(status_code=400, detail="El producto todavía no fue aprobado")
    duenio_id = row[1]

    # La regla de negocio sigue existiendo (el dueño necesita una cuenta declarada
    # antes de que la subasta empiece): si todavía no la cargó, se la creamos con
    # datos por default en vez de frenar el alta. La puede reemplazar después con
    # POST /duenio/cuenta-cobro.
    cursor.execute("SELECT 1 FROM cuenta_cobro_duenio WHERE duenio = ?", duenio_id)
    if not cursor.fetchone():
        cursor.execute(
            "INSERT INTO cuenta_cobro_duenio (duenio, datosFicticios, moneda) VALUES (?, ?, 'ARS')",
            duenio_id, f"CBU-AUTO-{duenio_id}",
        )

    cursor.execute("SELECT 1 FROM itemsCatalogo WHERE producto = ?", producto_id)
    if cursor.fetchone():
        raise HTTPException(status_code=409, detail="El producto ya está asignado a una subasta")

    cursor.execute("SELECT estado FROM subastas WHERE identificador = ?", body.subasta_id)
    subasta_row = cursor.fetchone()
    if not subasta_row:
        raise HTTPException(status_code=404, detail="Subasta no encontrada")
    if subasta_row[0] != "abierta":
        raise HTTPException(status_code=400, detail="La subasta no está abierta")

    cursor.execute("SELECT identificador FROM catalogos WHERE subasta = ?", body.subasta_id)
    catalogo_row = cursor.fetchone()
    if catalogo_row:
        catalogo_id = catalogo_row[0]
    else:
        responsable_id = _get_system_verificador_id(cursor)
        cursor.execute(
            """
            INSERT INTO catalogos (descripcion, subasta, responsable)
            OUTPUT INSERTED.identificador
            VALUES (?, ?, ?)
            """,
            f"Catálogo subasta {body.subasta_id}", body.subasta_id, responsable_id,
        )
        catalogo_id = cursor.fetchone()[0]

    cursor.execute(
        """
        INSERT INTO itemsCatalogo (catalogo, producto, precioBase, comision, subastado)
        OUTPUT INSERTED.identificador, INSERTED.precioBase, INSERTED.comision
        VALUES (?, ?, ?, ?, 'no')
        """,
        catalogo_id, producto_id, body.precio_base, body.comision,
    )
    item_row = cursor.fetchone()

    cursor.execute(
        "INSERT INTO item_cierre (item, cierre) VALUES (?, DATEADD(SECOND, ?, GETDATE()))",
        item_row[0], body.duracion_segundos,
    )
    db.commit()

    return AsignarSubastaResponse(
        item_identificador=item_row[0],
        producto=producto_id,
        subasta_id=body.subasta_id,
        precioBase=float(item_row[1]),
        comision=float(item_row[2]),
    )


@router.post("/items/{item_id}/cerrar-ahora", status_code=200)
def cerrar_item_ahora(item_id: int, db: pyodbc.Connection = Depends(get_db)):
    """Fuerza el cierre inmediato de un item, sin esperar al timer. Pensado para demos."""
    cursor = db.cursor()
    cursor.execute("SELECT 1 FROM itemsCatalogo WHERE identificador = ?", item_id)
    if not cursor.fetchone():
        raise HTTPException(status_code=404, detail="Item no encontrado")

    cursor.execute(
        """
        UPDATE item_cierre SET cierre = GETDATE() WHERE item = ?
        IF @@ROWCOUNT = 0 INSERT INTO item_cierre (item, cierre) VALUES (?, GETDATE())
        """,
        item_id, item_id,
    )
    cerrar_item_si_corresponde(db, item_id)
    return {"mensaje": "Item cerrado"}


@router.post(
    "/productos/{producto_id}/asignar-ubicacion-seguro",
    response_model=AsignarUbicacionSeguroResponse,
    status_code=201,
)
def asignar_ubicacion_seguro(
    producto_id: int,
    body: AsignarUbicacionSeguroBody,
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()

    cursor.execute("SELECT disponible FROM productos WHERE identificador = ?", producto_id)
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    if row[0] != "si":
        raise HTTPException(status_code=400, detail="El producto todavía no fue aprobado")

    cursor.execute("SELECT nombreSector FROM sectores WHERE identificador = ?", body.sector_id)
    sector_row = cursor.fetchone()
    if not sector_row:
        raise HTTPException(status_code=404, detail="Sector no encontrado")

    cursor.execute("SELECT 1 FROM seguros WHERE nroPoliza = ?", body.nro_poliza)
    if not cursor.fetchone():
        cursor.execute(
            "INSERT INTO seguros (nroPoliza, compania, polizaCombinada, importe) VALUES (?, ?, ?, ?)",
            body.nro_poliza, body.compania, body.poliza_combinada, body.importe,
        )

    cursor.execute("UPDATE productos SET seguro = ? WHERE identificador = ?", body.nro_poliza, producto_id)

    cursor.execute("DELETE FROM producto_sector WHERE producto = ?", producto_id)
    cursor.execute(
        "INSERT INTO producto_sector (producto, sector) VALUES (?, ?)",
        producto_id, body.sector_id,
    )
    db.commit()

    return AsignarUbicacionSeguroResponse(
        producto=producto_id,
        sector_nombre=sector_row[0],
        seguro_compania=body.compania,
        seguro_nro_poliza=body.nro_poliza,
    )
