import pyodbc
from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..schemas import ProductoRevisarBody, ProductoRevisarResponse

router = APIRouter(tags=["productos"])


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
    db.commit()

    return ProductoRevisarResponse(
        identificador=row[0],
        disponible=row[1],
        descripcionCatalogo=row[2],
    )
