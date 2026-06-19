# Contexto del Proyecto

App de subastas (TPO_DAI_1C2026).

## Reglas No Negociables

- Usa tipado fuerte en todo el flujo: Pydantic v2 en backend y TypeScript estricto + Zod en frontend.
- Los contratos de datos entre API y cliente deben coincidir exactamente.
- La base SQL Server/Azure SQL Edge es intocable: no se modifica el esquema original de cátedra.
- Toda funcionalidad nueva debe extenderse en tablas nuevas vinculadas por clave foránea.
- El registro/autenticación tiene dos etapas: estado inicial `pendiente`, sin contraseña, y la clave se habilita solo tras aprobación.

## Stack Objetivo

- Backend: Python, FastAPI, Pydantic, SQLAlchemy o pyodbc, JWT, passlib (bcrypt).
- Frontend: React Native, Expo Router (tabs), TypeScript, NativeWind, TanStack Query, React Hook Form + Zod, Context API/Zustand, Expo Secure Store.

## Forma de Trabajo

- Antes de implementar una nueva fase, consultar `README_PLAN_AUTENTICACION.md` si existe.
- Antes de escribir una pantalla o endpoint, resumir brevemente la estructura de datos que vas a usar.
- Manejar errores de forma explícita, por ejemplo HTTP 401 para `VERIFICATION_PENDING` y capturas de red en el frontend.
