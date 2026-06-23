import pyodbc
from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..schemas import MiProductoResponse, ProductoCreateBody
from .auth import _get_current_user

router = APIRouter(prefix="/duenio", tags=["duenio"])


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


@router.post("/productos", response_model=MiProductoResponse, status_code=201)
def cargar_producto(
    body: ProductoCreateBody,
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    cursor.execute("SELECT 1 FROM duenios WHERE identificador = ?", current_user["persona_id"])
    if not cursor.fetchone():
        raise HTTPException(status_code=403, detail="Usuario sin rol de dueño verificado")

    revisor_id = _get_system_verificador_id(cursor)

    cursor.execute(
        """
        INSERT INTO productos (fecha, disponible, descripcionCompleta, revisor, duenio)
        OUTPUT INSERTED.identificador, INSERTED.descripcionCompleta,
               INSERTED.descripcionCatalogo, INSERTED.disponible, INSERTED.fecha
        VALUES (CAST(GETDATE() AS DATE), 'no', ?, ?, ?)
        """,
        body.descripcionCompleta, revisor_id, current_user["persona_id"],
    )
    row = cursor.fetchone()
    db.commit()

    return MiProductoResponse(
        identificador=row[0],
        descripcionCompleta=row[1],
        descripcionCatalogo=row[2],
        disponible=row[3],
        fecha=row[4],
        estado="pendiente",
    )


@router.get("/mis-productos", response_model=list[MiProductoResponse])
def mis_productos(
    current_user: dict = Depends(_get_current_user),
    db: pyodbc.Connection = Depends(get_db),
):
    cursor = db.cursor()
    cursor.execute("SELECT 1 FROM duenios WHERE identificador = ?", current_user["persona_id"])
    if not cursor.fetchone():
        raise HTTPException(status_code=403, detail="Usuario sin rol de dueño verificado")

    cursor.execute(
        """
        SELECT p.identificador, p.descripcionCompleta, p.descripcionCatalogo, p.disponible, p.fecha,
               rp.aprobado, rp.motivoRechazo,
               s.identificador, s.fecha,
               sec.nombreSector,
               seg.compania, seg.nroPoliza
        FROM   productos          p
        LEFT JOIN revisiones_producto rp  ON rp.producto = p.identificador
        LEFT JOIN itemsCatalogo        ic ON ic.producto = p.identificador
        LEFT JOIN catalogos             c ON c.identificador = ic.catalogo
        LEFT JOIN subastas              s ON s.identificador = c.subasta
        LEFT JOIN producto_sector     psc ON psc.producto = p.identificador
        LEFT JOIN sectores            sec ON sec.identificador = psc.sector
        LEFT JOIN seguros              seg ON seg.nroPoliza = p.seguro
        WHERE  p.duenio = ?
        ORDER BY p.identificador DESC
        """,
        current_user["persona_id"],
    )

    resultado = []
    for r in cursor.fetchall():
        aprobado = r[5]
        if aprobado is None:
            estado = "pendiente"
        elif aprobado:
            estado = "aprobado"
        else:
            estado = "rechazado"

        resultado.append(
            MiProductoResponse(
                identificador=r[0],
                descripcionCompleta=r[1],
                descripcionCatalogo=r[2],
                disponible=r[3],
                fecha=r[4],
                estado=estado,
                motivo_rechazo=r[6],
                subasta_id=r[7],
                fecha_subasta=r[8],
                sector_nombre=r[9],
                seguro_compania=r[10],
                seguro_nro_poliza=r[11],
            )
        )
    return resultado
