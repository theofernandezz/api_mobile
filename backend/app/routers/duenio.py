import base64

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
    producto_id = row[0]

    documento_bytes = base64.b64decode(body.documento) if body.documento else None
    cursor.execute(
        """
        INSERT INTO detalle_producto (producto, titulo, categoria, procedencia, valorEstimado, documento)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        producto_id, body.titulo, body.categoria, body.procedencia, body.valor_estimado, documento_bytes,
    )

    for foto_b64 in body.fotos:
        try:
            foto_bytes = base64.b64decode(foto_b64)
        except Exception:
            raise HTTPException(status_code=422, detail="Formato de foto inválido")
        cursor.execute("INSERT INTO fotos (producto, foto) VALUES (?, ?)", producto_id, foto_bytes)

    db.commit()

    return MiProductoResponse(
        identificador=row[0],
        titulo=body.titulo,
        categoria=body.categoria,
        descripcionCompleta=row[1],
        descripcionCatalogo=row[2],
        procedencia=body.procedencia,
        valor_estimado=body.valor_estimado,
        tiene_documento=body.documento is not None,
        cantidad_fotos=len(body.fotos),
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
               dp.titulo, dp.categoria, dp.procedencia, dp.valorEstimado,
               CASE WHEN dp.documento IS NULL THEN 0 ELSE 1 END,
               (SELECT COUNT(*) FROM fotos f WHERE f.producto = p.identificador),
               rp.aprobado, rp.motivoRechazo,
               s.identificador, s.fecha,
               sec.nombreSector,
               seg.compania, seg.nroPoliza
        FROM   productos          p
        LEFT JOIN detalle_producto    dp ON dp.producto = p.identificador
        LEFT JOIN revisiones_producto rp ON rp.producto = p.identificador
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
        aprobado = r[11]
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
                titulo=r[5],
                categoria=r[6],
                procedencia=r[7],
                valor_estimado=float(r[8]) if r[8] is not None else None,
                tiene_documento=bool(r[9]),
                cantidad_fotos=r[10],
                estado=estado,
                motivo_rechazo=r[12],
                subasta_id=r[13],
                fecha_subasta=r[14],
                sector_nombre=r[15],
                seguro_compania=r[16],
                seguro_nro_poliza=r[17],
            )
        )
    return resultado
