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

Abrí la app **Docker Desktop** (tiene que estar corriendo el daemon, no alcanza con tener el CLI instalado) y verificá que el container `api_mobile-db-1` esté activo.  
Si no está, desde la raíz del proyecto:

```bash
docker compose up -d
```

### Paso 2 — Backend (FastAPI)

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0
```

`--host 0.0.0.0` es necesario para poder conectarte desde el celular (Expo Go) o el emulador — sin esto, el backend solo acepta conexiones desde la propia Mac.

Corre en `http://localhost:8000`  
Swagger (documentación interactiva): `http://localhost:8000/docs`

### Paso 3 — Frontend (Expo)

En **otra terminal**, desde la raíz del proyecto:

```bash
npx expo start
```

Presioná `a` para abrir en el emulador Android, o escaneá el QR con **Expo Go** desde el celular (mismo Wi-Fi que la compu).  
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

**Opción A — desde la app (recomendado para demo en Expo Go o emulador):**

En la pantalla de "Registro enviado" tocá el botón **"Simular aprobación"** (sección DEMO). Esto llama a `/admin/aprobar` y te redirige automáticamente a la pantalla de crear contraseña, sin salir de la app ni tocar el email.

**Opción B — desde la terminal:**

```bash
cd backend
source .venv/bin/activate
python scripts/aprobar.py --email usuario@email.com
```

Ambas opciones hacen lo mismo:
- Cambian `estado` a `aprobado`
- Generan un token de activación
- Disparan el email real con el link vía Resend (el envío ocurre en paralelo; no es necesario abrirlo para seguir el flujo)

> **Importante:** Resend en el plan gratuito solo envía a la dirección con la que te registraste en resend.com. Si el envío de mail falla, no debería bloquear el flujo de demo en la app porque la respuesta de `/admin/aprobar` ya trae el token necesario.

### 3. Activar la cuenta

Si usaste el botón de la app, ya estás en la pantalla de "Crear contraseña" — completá y listo.

Si aprobaste por script o necesitás reabrir el link manualmente, en la pantalla "Registro enviado" hay un campo para pegar el token y continuar desde ahí (no hace falta `adb` ni abrir el navegador).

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

> `10.0.2.2` es la IP del host **solo desde el emulador Android**. En iOS simulator o web usar `localhost`.  
> **Desde un celular físico con Expo Go** (mismo Wi-Fi que la compu), usar la IP LAN de la compu, ej. `http://192.168.3.69:8000` (obtenerla con `ipconfig getifaddr en0` en Mac). Cambiá el valor según dónde estés probando, y reiniciá Expo (`npx expo start -c`) después de editar `.env.local`.

---

## Problemas frecuentes

**"No tengo conexión a internet" en la app (emulador Android)**  
El emulador no puede usar `localhost` para llegar al host. Verificá que `.env.local` tenga `http://10.0.2.2:8000`. Reiniciá Expo después de cambiar el `.env`.

**El registro se queda cargando y termina en error de red (celular físico con Expo Go)**  
`10.0.2.2` no existe fuera del emulador. Poné la IP LAN de la compu en `.env.local` (ver sección de variables de entorno), confirmá que el celular esté en la misma red Wi-Fi, que el backend esté corriendo con `--host 0.0.0.0`, y reiniciá Expo con `npx expo start -c`. Si sigue sin conectar, el firewall de macOS puede estar bloqueando conexiones entrantes a Python — revisar Ajustes del Sistema → Red → Firewall.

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

**`docker compose up -d` falla con "no such file or directory" en el socket de Docker**  
El daemon de Docker Desktop no está corriendo. Abrí la app Docker Desktop y esperá a que el ícono indique que está activo antes de reintentar.

**`uvicorn` no arranca / parece colgado**  
El backend no se conecta a la base al arrancar (la conexión es por request), así que debería levantar al instante sin necesidad de Docker corriendo. Esperá a ver `Application startup complete` antes de asumir que se colgó.
