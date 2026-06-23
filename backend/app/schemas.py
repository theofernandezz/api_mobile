from datetime import date, time, timedelta
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


class RegistroEtapa1Body(BaseModel):
    nombre: str = Field(min_length=1, max_length=150)
    documento: str = Field(min_length=1, max_length=20)
    direccion: str | None = Field(default=None, max_length=250)
    pais_id: int | None = None
    email: EmailStr
    foto_frontal: str | None = None
    foto_dorso: str | None = None


class RegistroEtapa1Response(BaseModel):
    persona_id: int
    email: str
    estado: str


class RegistroEtapa2Body(BaseModel):
    email: EmailStr
    nueva_password: str = Field(min_length=8)


class MensajeResponse(BaseModel):
    mensaje: str


class LoginBody(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class MeResponse(BaseModel):
    persona_id: int
    nombre: str
    documento: str
    direccion: str | None
    email: str
    estado_credencial: str
    es_cliente: bool
    es_duenio: bool


class AprobarBody(BaseModel):
    email: EmailStr


class AprobarResponse(BaseModel):
    mensaje: str
    token: str


class ActivarValidateResponse(BaseModel):
    email: str
    persona_id: int


class ActivarBody(BaseModel):
    nueva_password: str = Field(min_length=8)


class SubastaCreateBody(BaseModel):
    fecha: date
    hora: time
    categoria: Literal["comun", "especial", "plata", "oro", "platino"]
    ubicacion: str | None = Field(default=None, max_length=350)

    @field_validator("fecha")
    @classmethod
    def fecha_con_anticipacion(cls, v: date) -> date:
        # chkFecha (SQL): fecha > dateAdd(dd, 10, getdate()); getdate() incluye la hora actual,
        # así que exigimos +10 días estrictos (es decir, al menos 11 días de calendario) para
        # que el insert nunca choque con el check sin importar la hora en que se llame.
        minima = date.today() + timedelta(days=10)
        if v <= minima:
            raise ValueError(f"La fecha debe ser posterior a {minima.isoformat()} (mínimo 10 días de anticipación)")
        return v


class SubastaResponse(BaseModel):
    identificador: int
    fecha: date
    hora: time
    estado: str
    ubicacion: str | None
    categoria: str


class ItemCatalogoResponse(BaseModel):
    identificador: int
    producto: int
    descripcionCompleta: str
    descripcionCatalogo: str | None
    precioBase: float
    comision: float
    subastado: str


class PujaCreateBody(BaseModel):
    asistente: int
    item: int
    importe: float = Field(gt=0)


class PujaResponse(BaseModel):
    identificador: int
    asistente: int
    item: int
    importe: float
    ganador: str


class ProductoRevisarBody(BaseModel):
    aprobado: bool
    descripcion_catalogo: str | None = Field(default=None, max_length=500)
    motivo_rechazo: str | None = Field(default=None, max_length=500)

    @model_validator(mode="after")
    def descripcion_o_motivo_segun_corresponda(self) -> "ProductoRevisarBody":
        if self.aprobado and not self.descripcion_catalogo:
            raise ValueError("descripcion_catalogo es obligatoria cuando aprobado=true")
        if not self.aprobado and not self.motivo_rechazo:
            raise ValueError("motivo_rechazo es obligatorio cuando aprobado=false")
        return self


class ProductoRevisarResponse(BaseModel):
    identificador: int
    disponible: str
    descripcionCatalogo: str | None


class ItemDetalleResponse(BaseModel):
    identificador: int
    producto: int
    descripcionCompleta: str
    descripcionCatalogo: str | None
    precioBase: float
    comision: float
    subastado: str
    duenio_nombre: str
    fotos: list[str]
    mejor_oferta: float | None


class ProductoCreateBody(BaseModel):
    titulo: str = Field(min_length=1, max_length=150)
    categoria: Literal["relojes", "arte", "joyas", "otros"]
    descripcionCompleta: str = Field(min_length=1, max_length=300)
    procedencia: str | None = Field(default=None, max_length=1000)
    valor_estimado: float | None = Field(default=None, gt=0)
    fotos: list[str] = Field(min_length=4, max_length=5)
    documento: str | None = None


class MiProductoResponse(BaseModel):
    identificador: int
    titulo: str | None
    categoria: str | None
    descripcionCompleta: str
    descripcionCatalogo: str | None
    procedencia: str | None
    valor_estimado: float | None
    tiene_documento: bool
    cantidad_fotos: int
    disponible: str
    fecha: date | None
    estado: Literal["pendiente", "aprobado", "rechazado"]
    motivo_rechazo: str | None = None
    subasta_id: int | None = None
    fecha_subasta: date | None = None
    sector_nombre: str | None = None
    seguro_compania: str | None = None
    seguro_nro_poliza: str | None = None


class AsistenteResponse(BaseModel):
    identificador: int
    numeroPostor: int


class MiPujaResponse(BaseModel):
    identificador: int
    item: int
    descripcionProducto: str
    subasta_id: int
    categoria_subasta: str
    fecha_subasta: date | None
    importe: float
    estado: Literal["ganando", "superada", "finalizada"]


class AsignarSubastaBody(BaseModel):
    subasta_id: int
    precio_base: float = Field(gt=0.01)
    comision: float = Field(gt=0.01)


class AsignarSubastaResponse(BaseModel):
    item_identificador: int
    producto: int
    subasta_id: int
    precioBase: float
    comision: float


class SectorResponse(BaseModel):
    identificador: int
    nombreSector: str
    codigoSector: str | None


class AsignarUbicacionSeguroBody(BaseModel):
    sector_id: int
    nro_poliza: str = Field(min_length=1, max_length=50)
    compania: str = Field(min_length=1, max_length=100)
    importe: float = Field(gt=0)
    poliza_combinada: Literal["si", "no"] = "no"


class AsignarUbicacionSeguroResponse(BaseModel):
    producto: int
    sector_nombre: str
    seguro_compania: str
    seguro_nro_poliza: str
