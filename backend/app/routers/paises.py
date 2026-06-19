import pyodbc
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from ..database import get_db

router = APIRouter(prefix="/paises", tags=["paises"])


class PaisResponse(BaseModel):
    numero: int
    nombre: str


@router.get("", response_model=list[PaisResponse])
def listar_paises(db: pyodbc.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT numero, nombre FROM paises ORDER BY nombre")
    return [PaisResponse(numero=row[0], nombre=row[1]) for row in cursor.fetchall()]
