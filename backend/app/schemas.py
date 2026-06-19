from pydantic import BaseModel, EmailStr, Field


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
