from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers import activacion, auth, cliente, duenio, multas, paises, productos, pujos, subastas

app = FastAPI(title="Subastas API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(activacion.router)
app.include_router(paises.router)
app.include_router(subastas.router)
app.include_router(pujos.router)
app.include_router(productos.router)
app.include_router(duenio.router)
app.include_router(cliente.router)
app.include_router(multas.router)
