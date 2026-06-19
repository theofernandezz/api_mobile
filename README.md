# TPO DAI 1C2026 — App de Subastas

## Requisitos previos

- Docker Desktop instalado y corriendo
- Node.js + npm
- Python 3.12
- Android Studio con emulador configurado
- VS Code con extensión **mssql** (para ver la DB)

---

## Levantar el entorno completo

### Paso 1 — Base de datos

Abrí Docker Desktop y verificá que el container `api_mobile-db-1` esté corriendo.  
Si no está, desde la raíz del proyecto:

```bash
docker compose up -d
```

### Paso 2 — Backend (FastAPI)

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload
```

Corre en `http://localhost:8000`  
Swagger (documentación interactiva): `http://localhost:8000/docs`

### Paso 3 — Frontend (Expo)

En **otra terminal**, desde la raíz del proyecto:

```bash
npx expo start
```

Presioná `a` para abrir en el emulador Android.  
Si el emulador no conecta, presioná `r` para recargar.

---

## Flujo de registro completo

### 1. Registrar un usuario

Completá el formulario en la app (nombre, DNI, email, dirección).  
El usuario queda en estado `pendiente` en la DB.

Verificar en VS Code (mssql):
```sql
SELECT * FROM credenciales
-- estado debe ser 'pendiente'
```

### 2. Aprobar el usuario (simular al empleado)

Primero asegurate de que el `estado` esté en `pendiente`. Si lo cambiaste manualmente a `aprobado`, revertilo:

```sql
UPDATE credenciales SET estado = 'pendiente' WHERE email = 'usuario@email.com'
```

Luego corré el script desde la terminal del backend:

```bash
cd backend
source .venv/bin/activate
python scripts/aprobar.py --email usuario@email.com
```

Esto hace tres cosas:
- Cambia `estado` a `aprobado`
- Genera un token de activación
- Envía el email real con el link via Resend

> **Importante:** Resend en el plan gratuito solo envía a la dirección con la que te registraste en resend.com. Chequeá spam si no llega.

### 3. Activar la cuenta

El email tiene un link del estilo `http://localhost:8081/activar/TOKEN`.

**Si lo abrís desde la Mac** → se abre en el navegador (versión web de Expo). Funciona igual, podés crear la contraseña ahí.

**Si querés abrirlo en el emulador** → copiá el token del link y ejecutá:

```bash
adb shell am start -W -a android.intent.action.VIEW -d "http://localhost:8081/activar/EL_TOKEN_ACÁ"
```

### 4. Iniciar sesión

Con la contraseña creada, iniciá sesión en el emulador. Listo.

---

## Conexión a la base de datos (VS Code mssql)

`Cmd+Shift+P` → **MS SQL: Add Connection**

| Campo      | Valor            |
|------------|------------------|
| Server     | `localhost,1433` |
| Database   | `subastas`       |
| Auth       | SQL Login        |
| User       | `sa`             |
| Password   | `Subastas2026!`  |
| Trust cert | Yes              |

### Consultas útiles para la demo

```sql
-- Ver usuarios registrados
SELECT * FROM personas

-- Ver estado de credenciales (acá está pendiente/aprobado)
SELECT * FROM credenciales

-- Ver tokens de activación generados
SELECT * FROM tokens_activacion

-- Ver fotos del DNI cargadas
SELECT identificador, persona_id, tipo FROM fotos_dni
```

---

## Limpiar la base de datos

Ejecutar en este orden (respeta las foreign keys):

```sql
DELETE FROM tokens_activacion
DELETE FROM fotos_dni
DELETE FROM solicitudes_registro
DELETE FROM credenciales
DELETE FROM personas
```

---

## Variables de entorno

**`backend/.env`** — no commitear:
```
DB_SERVER=localhost,1433
DB_NAME=subastas
DB_USER=sa
DB_PASSWORD=Subastas2026!
JWT_SECRET=cambia-esto-en-produccion
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=60
RESEND_API_KEY=<tu_key_de_resend>
FRONTEND_URL=http://localhost:8081
```

**`.env.local`** (raíz del proyecto) — no commitear:
```
EXPO_PUBLIC_API_URL=http://10.0.2.2:8000
```

> `10.0.2.2` es la IP del host desde el emulador Android. En iOS simulator o web usar `localhost`.

---

## Problemas frecuentes

**"No tengo conexión a internet" en la app**  
El emulador Android no puede usar `localhost` para llegar al host. Verificá que `.env.local` tenga `http://10.0.2.2:8000`. Reiniciá Expo después de cambiar el `.env`.

**"command not found: python"**  
Usar `python3` o activar el venv primero:
```bash
source .venv/bin/activate
python scripts/aprobar.py --email ...
```

**El script de aprobación falla con "ya está en estado aprobado"**  
Revertir manualmente y volver a correr:
```sql
UPDATE credenciales SET estado = 'pendiente' WHERE email = 'usuario@email.com'
```

**El emulador no conecta a Expo**  
Presioná `r` en la terminal de Expo, o en el emulador `Ctrl+M` → Reload.

**El link de activación abre el navegador en vez del emulador**  
Es normal al clickear desde la Mac. Completá el flujo en el navegador o usá `adb` para abrirlo en el emulador (ver sección de activación).
