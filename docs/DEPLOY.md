# Despliegue gratis (Neon + Render + Vercel)

Todo en planes gratuitos. Orden: Neon → Render → Vercel.

## 1. Neon (PostgreSQL)

1. Crea un proyecto (plan Free) en una región de Europa (p. ej. Frankfurt), la misma zona que Render.
2. En **Connect**, desactiva **Connection pooling** y copia la cadena _directa_ (sin `-pooler` en el host).
   Flyway crea las tablas al arrancar el backend y se lleva mejor con la conexión directa.
3. La cadena es `postgresql://USUARIO:CONTRASEÑA@HOST/BASE?sslmode=require`. Para Render se parte en tres:
   - `DB_URL` = `jdbc:postgresql://HOST/BASE?sslmode=require`
   - `POSTGRES_USER` = `USUARIO`
   - `POSTGRES_PASSWORD` = `CONTRASEÑA`

En Neon no hay que poner variables de entorno.

## 2. Render (backend)

New → **Web Service** → el repo de GitHub → plan **Free**.

| Campo | Valor |
| --- | --- |
| Name | `listenup-demo-api` (la URL será `https://listenup-demo-api.onrender.com`) |
| Region | Frankfurt |
| Language | Docker |
| Root Directory | `backend` |
| Dockerfile Path | `./Dockerfile` |
| Health Check Path | `/api/health` |

Variables de entorno:

| Variable | Valor |
| --- | --- |
| `DB_URL` | la JDBC de Neon del paso 1 |
| `POSTGRES_USER` | usuario de Neon |
| `POSTGRES_PASSWORD` | contraseña de Neon |
| `JWT_SECRET` | 48+ caracteres al azar: `openssl rand -base64 48` (uno nuevo, no el de local) |
| `COOKIE_SECURE` | `true` |
| `ADMIN_EMAIL` | tu correo para la cuenta admin |
| `ADMIN_PASSWORD` | una contraseña larga (si la cambias, al redesplegar cambia la de tu cuenta y se cierran tus sesiones) |
| `REGISTRATION_ENABLED` | `false` (ya es el valor por defecto: los visitantes entran como invitados) |
| `GUESTS_PER_HOUR` | opcional: invitados nuevos por hora y por IP (por defecto 10) |
| `MYMEMORY_EMAIL` | opcional: un email de contacto; MyMemory da más traducciones al día |
| `DEEPL_API_KEY` | opcional: clave de DeepL API Free; si está, se traduce con DeepL y MyMemory queda de respaldo |

`PORT` la pone Render solo.

### Invitados y registro

Los visitantes entran con **Try it as a guest**: una cuenta temporal que se borra, con todo lo
que haya guardado, a las 24 horas. El registro normal está cerrado y el frontend no tiene
pantalla de registro; si algún día lo abres, las cuentas se crean solo por la API.

Render → servicio `listenup-demo-api` → **Environment** → `REGISTRATION_ENABLED` → `true` (abierto) o
`false` (cerrado) → guarda eligiendo la opción que también despliega (deploy). En un par de
minutos se aplica. Las cuentas que
ya existen siguen entrando aunque esté cerrado; las que se crearon mientras estaba abierto no se
borran solas.

Tú entras siempre con `ADMIN_EMAIL` y `ADMIN_PASSWORD` en la pantalla **Sign in**. La memoria de Java ya va limitada en el Dockerfile (`JAVA_TOOL_OPTIONS`).

Comprueba que `https://listenup-demo-api.onrender.com/api/health` responde `{"status":"UP"}`.

## 3. Vercel (frontend)

1. Si Render te dio otra URL (p. ej. `listenup-demo-api-abcd.onrender.com`), cámbiala en `frontend/vercel.json` y haz push.
2. Add New → Project → el repo → **Root Directory** `frontend`. Vite se detecta solo
   (build `npm run build`, salida `dist`). No hace falta ninguna variable de entorno.
3. Abre la URL de Vercel en el móvil → menú del navegador → **Añadir a pantalla de inicio**.

## A tener en cuenta

- Render free se duerme tras 15 min sin uso: la primera petición tarda ~1 min en despertar.
  Si la app da error al abrirla, espera y recarga.
- Neon free también se suspende cuando no se usa; despierta solo en un segundo.
- La base de datos de la nube empieza vacía (con los clips, gramática y vocabulario semilla);
  el progreso local no se copia.
