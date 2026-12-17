# ListenUp por dentro

Explicación del proyecto para preparar entrevistas: cómo está montado, qué pasa en cada petición
importante y por qué se tomó cada decisión. Los nombres de clases y archivos son los reales del
código, así que puedes abrirlos mientras lo lees.

> **Demo pública.** En esta versión las escenas son propias y las lee la voz del navegador (no hay
> vídeos de series), no hay registro y se entra como invitado con un clic. Lo explica la sección 7.

---

## 1. Arquitectura en una imagen

```mermaid
flowchart LR
    U[Navegador<br/>React 18 + TypeScript] -->|"HTTP :3000"| N[nginx<br/>contenedor frontend]
    N -->|"archivos estáticos<br/>(la SPA compilada)"| U
    N -->|"/api/* (proxy)"| B[Spring Boot 3<br/>contenedor backend]
    B -->|JPA + Flyway| D[(PostgreSQL 16<br/>contenedor db)]
    U -.->|"IFrame Player API<br/>(solo clips con vídeo)"| Y[YouTube]
```

- **Tres contenedores** con Docker Compose: `db`, `backend` y `frontend`. Un solo comando:
  `docker compose up --build`.
- **nginx** sirve el frontend y reenvía `/api` al backend. Así navegador y API tienen el **mismo
  origen** (`localhost:3000`): la cookie del refresh token funciona sin trucos y no hace falta
  CORS (en desarrollo lo hace el proxy de Vite).
- **El vídeo nunca pasa por nuestro servidor**: si un clip tiene vídeo, el navegador lo carga
  directamente de YouTube con su reproductor oficial y nosotros solo guardamos su id y los
  segundos. Las escenas de la demo no tienen vídeo: las lee la voz del navegador.
- **Backend organizado por funcionalidad** (*package by feature*), no por capas:

| Paquete | Qué hace |
| --- | --- |
| `checker` | El corrector: normaliza textos y alinea palabras. Lógica pura, sin base de datos. |
| `clip` | Clips, líneas, colecciones, panel de admin, importación de la semilla. |
| `attempt` | Corregir y revelar respuestas, guardar intentos, XP, progreso, siguiente clip. |
| `auth`, `user` | Login, invitados, JWT, refresh tokens, usuario ADMIN inicial, limpieza de invitados. |
| `review` | Repaso espaciado (Leitner). |
| `vocabulary`, `dictionary`, `grammar`, `wordofday`, `stats`, `exam` | Funciones extra. |
| `common` | Seguridad, rate limiting y errores con formato `ProblemDetail`. |

- **Base de datos con migraciones Flyway** (`V1` a `V11`). Hibernate solo *valida* que el esquema
  coincide (`ddl-auto: validate`); nunca lo cambia. Las reglas importantes están también en la
  base de datos (por ejemplo, `CHECK` de que un clip dure entre 1 y 20 s).

---

## 2. Recorrido de una petición: desde que pulso "Check" hasta que veo los colores

Supongamos que estoy en la parte 1 de una escena y escribo `have you seen my keys`.

1. **Los huecos** (`frontend/src/components/ClozeLine.tsx`). Cada palabra es una caja. El
   componente padre, `DictationExercise.tsx`, guarda lo escrito como una lista por línea
   (`words[línea][palabra]`).
2. **El botón Check** llama a `checkLine(clipId, línea, respuesta)` (`api/clips.ts`) a través de
   una *mutation* de TanStack Query, que gestiona el estado de carga y el error.
3. **`apiFetch`** (`api/client.ts`) es la única puerta hacia la API: añade
   `Authorization: Bearer <token>` si hay sesión y convierte los errores en `ApiError`. Si el
   servidor responde 401 porque el token ha caducado, pide uno nuevo con el refresh token
   **una sola vez** y repite la petición (si llegan varias a la vez, comparten el mismo refresh).
4. **nginx** reenvía `POST /api/clips/42/lines/0/check` al backend.
5. **Spring Security** (`common/security/SecurityConfig.java`): el filtro de rate limiting (solo
   para `/api/auth/*`), la validación del JWT (firma y caducidad) y las reglas de acceso. Esta
   ruta está abierta a invitados, pero el servicio solo les deja usar los clips de demo.
6. **`AttemptController` → `AttemptService.checkLine`**: busca el clip, comprueba si el usuario
   puede practicarlo (si no, 401 "Sign in to practice this clip") y saca el texto de esa línea.
7. **`AnswerChecker.check`** compara la respuesta con la frase correcta (sección 3).
8. **`CheckResponse.from`** aplica la **regla anti-trampas**: si no has superado la línea, la
   respuesta solo lleva lo que tú escribiste y el estado de cada palabra; las palabras correctas
   (`expected`) y la frase (`transcript`) solo van si la has superado.
9. **De vuelta en el navegador**, `DiffView.tsx` pinta cada palabra según su estado. No depende
   solo del color: cada estado tiene también un icono y un subrayado o tachado (accesibilidad).
10. Junto al texto, el navegador manda lo escrito en **cada casilla** (`words`). Como hay un hueco
    por palabra, el servidor compara cada casilla con la palabra de su hueco
    (`AnswerChecker.checkWords`) en vez de alinear el texto libre: así una pista bien puesta nunca
    se empareja con otro hueco y una casilla vacía es una palabra que falta.
11. Cuando termino la escena ("Finish scene"), el `check` de la escena entera hace lo mismo y
    además **guarda el intento** (`Attempt`), suma **XP** y actualiza el **repaso espaciado**.

---

## 3. El corrector, paso a paso

No se usa IA: es un algoritmo propio, con tests y un mínimo del 90 % de cobertura en el build.

**Frase correcta:** `I'm going to tell you a secret.`
**Respuesta:** `im gonna tel you secret`

### 3.1. Normalizar (`TextNormalizer`, `ContractionMap`, `NumberWords`)

- Minúsculas, fuera la puntuación, apóstrofos tipográficos (`’`) convertidos en rectos.
- Contracciones e informales a su forma larga: `I'm` → `i am`, `gonna` → `going to`.
- Números del 0 al 20 en palabras: `2` → `two`.
- Si una contracción es ambigua (`he's` = `he is` / `he has`), se generan **todas las variantes**
  y al final se queda la que más favorece al usuario.

Resultado:

```
esperado: i  am  going  to  tell  you  a  secret
escrito:  im     going  to  tel   you     secret
```

(`im` sin apóstrofo no es una contracción reconocida, así que se queda tal cual.)

### 3.2. Alinear palabras (`WordAligner`)

Es una **distancia de edición entre listas de palabras**, como Levenshtein pero con palabras en
vez de letras (la idea del algoritmo Needleman–Wunsch). Se rellena una tabla `costs[i][j]` = el
coste mínimo de alinear las primeras `i` palabras esperadas con las primeras `j` escritas. Costes:

| Operación | Coste |
| --- | --- |
| Emparejar dos palabras iguales | 0 |
| Emparejar una "casi bien" | 1 |
| Emparejar una incorrecta, o dejar una palabra sin pareja (falta o sobra) | 2 |

Que "casi bien" cueste menos hace que el alineador prefiera juntar `tell` con `tel` antes que con
otra palabra. Después se recorre la tabla desde el final (*traceback*) y sale una lista de tokens.

**"Casi bien"** (`MISSPELLED`) = como mucho 1 letra de diferencia en palabras de hasta 5 letras y
2 en las más largas (distancia de letras en `LetterDistance`).

Resultado real del corrector con este ejemplo:

```
i       → (nada)  MISSING
am      → im      MISSPELLED   (1 letra de diferencia en una palabra corta)
going   → going   CORRECT
to      → to      CORRECT
tell    → tel     MISSPELLED
you     → you     CORRECT
a       → (nada)  MISSING
secret  → secret  CORRECT
```

Fíjate en `im`: el alineador lo empareja con `am` (casi igual, coste 1) y deja `i` sin pareja,
porque esa combinación es la de menor coste total.

### 3.3. Precisión

`precisión = (correctas + casi_bien / 2) / palabras esperadas` = (4 + 2 / 2) / 8 = **62,5 %**. Se
supera con **90 % o más**. Las palabras de más (`EXTRA`) no suman, pero se marcan.

---

## 4. Login con JWT y refresh token

```mermaid
sequenceDiagram
    participant N as Navegador
    participant S as Backend
    N->>S: POST /api/auth/login {email, password}
    S->>S: BCrypt compara la contraseña
    S-->>N: { accessToken, user } + cookie refresh_token (httpOnly)
    N->>S: GET /api/progress/me  Authorization: Bearer <accessToken>
    S-->>N: 200
    Note over N,S: 15 minutos después el access token caduca
    N->>S: GET /api/progress/me (token caducado)
    S-->>N: 401
    N->>S: POST /api/auth/refresh (envía la cookie sola)
    S->>S: busca el hash del token, lo borra y crea otro (rotación)
    S-->>N: { accessToken nuevo } + cookie nueva
    N->>S: repite GET /api/progress/me
```

- **Access token**: JWT firmado con HS256 (`JWT_SECRET`), dura **15 minutos** y lleva el id del
  usuario (`sub`) y su rol (`roles`). El backend no guarda nada: le basta con comprobar la firma.
  El frontend lo guarda **solo en memoria** (`api/session.ts`), nunca en `localStorage`, donde un
  script inyectado (XSS) podría leerlo.
- **Refresh token**: un valor aleatorio de 32 bytes que dura **7 días** y viaja en una cookie
  `httpOnly` (JavaScript no puede leerla), `SameSite=Strict` (no se envía desde otras webs) y
  `Path=/api/auth` (no viaja en el resto de peticiones).
- En la base de datos se guarda solo su **hash SHA-256** (`refresh_tokens`): quien leyera la
  tabla no podría usarlo.
- **Rotación**: cada refresh token sirve una sola vez. Al usarlo se borra y se emite otro. El
  **logout** lo borra de verdad, algo que con un JWT puro no se puede hacer.
- **Al recargar la página** se pierde el access token (estaba en memoria); `main.tsx` llama a
  `refreshSession()` y, si la cookie sigue viva, la sesión se recupera sola.
- Contraseñas con **BCrypt**; el login responde lo mismo si el email no existe o si la contraseña
  está mal, para no revelar qué emails están registrados.
- **Rate limiting** en `/api/auth/*`: 20 peticiones por minuto por IP (`FixedWindowRateLimiter`).

---

## 5. Repaso espaciado (Leitner)

Idea: lo que fallas vuelve pronto y, cada vez que lo aciertas, tarda más en volver.

| Caja | Vuelve a los |
| --- | --- |
| 1 | 1 día |
| 2 | 3 días |
| 3 | 7 días |
| 4 | 14 días |
| 5 | aprendido: no vuelve |

- Solo entran los clips que **fallas** o en los que pulsas "Show answer": van a la caja 1.
- Si aciertas un clip **cuando le toca** el repaso, sube una caja. Acertarlo antes de tiempo no
  cuenta (si no, bastaría con repetirlo enseguida para "aprenderlo").
- Un fallo lo devuelve siempre a la caja 1.
- Código: `review/Leitner.java` (reglas puras, con tests), `ReviewItem` (caja y fecha) y
  `ReviewService`, al que llama `AttemptService` en cada intento. `GET /api/review/today` devuelve
  los clips cuya fecha ya ha llegado.

---

## 6. Otras decisiones que conviene saber explicar

- **XP**: superar una escena da `20 × precisión`, menos 2 por cada pista extra y 1 por cada
  repetición a partir de la cuarta, con un mínimo de 5. Sin superarla, 0.
- **Escenas por líneas**: cada clip guarda sus líneas con el segundo de inicio y, si se ha
  ajustado de oído, el de fin. El reproductor (`SegmentController`) consulta la posición del vídeo
  cada 50 ms y lo pausa al llegar al final de la línea, porque YouTube no tiene "para en el segundo
  X".
- **Huecos por letra**: el backend envía la *forma* de cada palabra (`___'_`), nunca la palabra.
- **Contenido**: las escenas de la demo están escritas para ella y las lee la voz del navegador.
  El panel de admin sigue aceptando clips de YouTube; tampoco entonces se descarga ningún vídeo.
- **Diccionario** (`dictionary/DictionaryService`): al hacer clic en una palabra de una frase ya
  superada o revelada se ve su significado. No es IA: el backend consulta la API REST de
  Wiktionary (CC BY-SA, por eso se cita la fuente) y hace de intermediario por tres motivos: el
  navegador solo habla con nuestra API, la respuesta llega siempre igual (texto sin el HTML de
  Wiktionary, significados agrupados por tipo de palabra, con ejemplo) y se guarda en caché, porque
  las mismas palabras se repiten entre usuarios. La ruta es pública pero con límite de 30 peticiones
  por minuto y por IP, y solo acepta una palabra suelta. Si Wiktionary falla se responde 503; si no
  conoce la palabra, 404 (y eso también se guarda en caché). Se busca primero tal cual ("I" es el
  pronombre) y luego en minúsculas ("You're" al principio de frase). Para el español hay un enlace a
  WordReference, un diccionario hecho por personas: así no hace falta traducción automática.
- **Pronunciación y sonidos**: `GET /api/dictionary/{word}/pronunciation` (`PronunciationService`)
  lee el texto de la página de Wiktionary (`{{IPA|en|...}}` y `{{audio|en|archivo|a=US}}`) y
  devuelve la transcripción y grabaciones reales de personas, una por acento y primero US, porque
  la mayoría de las escenas usan voz americana. No hay voz sintética. El audio se sirve en mp3 desde Wikimedia
  Commons (la carpeta del archivo sale del MD5 de su nombre), porque Safari no reproduce los .ogg
  originales. Al principio se usaba Free Dictionary API, pero su servidor de audio empezó a
  responder 403 (Cloudflare) y no sonaba nada: por eso se va a la fuente. La página `/sounds` es
  solo frontend (`data/sounds.ts`): contenido fijo sin nada que guardar. Son tarjetas por grupo
  (vocales / consonantes) que abren una ventana con el sonido; cada ejemplo pide su pronunciación
  al pulsarlo (no al cargar la página) y reutiliza ese mismo endpoint y su caché. Si la grabación
  no se puede reproducir, el botón lo dice ("no audio") en vez de quedarse callado.
- **Gramática** (`grammar/`): los temas y ejercicios no están en la base de datos sino en
  `grammar/topics.json`, porque son contenido fijo que no se edita desde la app. `GrammarCatalog`
  lo carga al arrancar y lo valida (cada hueco `___`, cada respuesta entre las opciones): si hay un
  error, la app no arranca, en vez de fallar delante de un usuario. El tema llega al navegador
  **sin respuestas** y con las opciones barajadas; cada ejercicio se corrige en el servidor al
  contestarlo, y solo entonces llegan la respuesta y la explicación. (Al principio llegaban con el
  tema y la revisión de seguridad lo vio: se leían en el navegador y daban un 10/10 sin saber nada.)
  La nota que se guarda también la calcula el servidor. Solo se guarda la mejor (`grammar_scores`).
- **Cabeceras de seguridad**: nginx manda una CSP (solo se ejecuta nuestro JavaScript y el
  reproductor de YouTube; si alguien consiguiera colar HTML, su `<script>` no correría) y prohíbe
  meter la app dentro de otra web (`X-Frame-Options`, `frame-ancestors`).
- **IA**: el SPEC la proponía como opcional (fase 7); se descartó por decisión del autor.

---

## 7. Diez preguntas de entrevista (con respuesta corta)

**1. ¿Por qué hiciste tu propio corrector en vez de usar IA?**
Porque necesitaba algo determinista, gratis, rápido y comprobable con tests. Una IA puede dar
resultados distintos con la misma respuesta y cuesta dinero en cada corrección. El problema
encaja muy bien en un algoritmo clásico de distancia de edición.

**2. ¿Qué complejidad tiene el alineador?**
O(n·m) en tiempo y memoria, con n y m el número de palabras de cada frase. Como las frases son
cortas (máximo 300 caracteres), son unos pocos miles de operaciones.

**3. ¿Cómo evitas que alguien vea la respuesta en la pestaña Network?**
El DTO público del clip no tiene campo de transcripción, así que no se puede enviar por descuido.
La corrección solo incluye las palabras correctas si la respuesta supera el 90 %. Un test de
integración comprueba que una respuesta fallida no contiene ninguna palabra de la frase.

**4. ¿Por qué el access token en memoria y el refresh token en una cookie?**
Lo que está en memoria no sobrevive a un XSS que lea `localStorage`, y dura solo 15 minutos. La
cookie `httpOnly` no la puede leer JavaScript, y con `SameSite=Strict` el navegador no la envía
desde otras webs, lo que protege frente a CSRF.

**5. ¿Qué gana la rotación de refresh tokens?**
Cada token vale una vez: si alguien roba uno ya usado, no le sirve. Y al guardarlos en la base de
datos (hasheados), el logout los invalida de verdad, cosa que un JWT puro no permite.

**6. ¿Por qué Testcontainers y no H2?**
Para probar contra el mismo PostgreSQL de producción, con las mismas migraciones Flyway. Con H2
pasarían tests que fallarían en real (tipos, `ON CONFLICT`, expresiones regulares de Postgres...).
El contenedor se arranca una vez y lo comparten todas las clases de test.

**7. ¿Qué es "deny by default" en tu configuración de seguridad?**
La última regla de `SecurityConfig` es `anyRequest().denyAll()`. Si alguien añade un endpoint y se
olvida de configurarlo, queda bloqueado en vez de expuesto. Hay un test que lo comprueba.

**8. ¿Por qué *package by feature*?**
Todo lo de una funcionalidad (entidad, repositorio, servicio, controlador, DTOs) está junto, así
que los cambios suelen tocar una sola carpeta y las clases pueden ser de paquete (no públicas).
Con capas (`controllers/`, `services/`...) cada cambio se reparte por todo el proyecto.

**9. ¿Cómo hiciste que un vídeo de YouTube se pare en un segundo exacto?**
La IFrame API no tiene "para en X". Mientras el vídeo suena, `SegmentController` mira la posición
cada 50 ms y lo pausa al pasar el final. Como el controlador recibe un objeto con solo los métodos
que usa, se prueba con un reproductor falso en Vitest.

**10. Si la app tuviera muchos usuarios, ¿qué cambiarías primero?**
El rate limiting está en memoria y solo vale con una instancia: lo movería a Redis. Las
estadísticas cargan todos los intentos del usuario y las calculan en Java: con muchos datos las
agruparía en SQL o guardaría resúmenes diarios. Los clips al azar del examen usan
`ORDER BY random()`, que recorre toda la tabla: con muchos clips usaría otra estrategia. Los tres
puntos están marcados en el código con comentarios `ponytail:`.

---

## 7. La demo pública: escenas de voz e invitados

- **Escenas de voz.** Un clip sin `youtube_video_id` (`V27__voice_scenes.sql`) es una escena de
  voz: `VoiceClipPlayer` lee cada línea con la Web Speech API del navegador, con voz `en-GB` o
  `en-US` según el acento. Sus segundos solo ordenan las frases. Contrapartida: la voz necesita el
  texto, así que en estas escenas `ClipResponse` manda cada línea en `spoken` y quien mire la red
  puede verla. En los clips con vídeo eso nunca pasa (hay un test que lo comprueba).
- **Invitados.** `POST /api/auth/guest` crea un `User` con `guest = true`, rol `USER` (nunca
  `ADMIN`), un email `@guest.invalid` (dominio reservado que no puede existir) y una contraseña al
  azar que se cifra y se olvida: no se puede entrar en esa cuenta con el formulario. La sesión es
  la misma de siempre (access token + refresh token), así que el invitado puede usarlo todo menos
  `/api/admin/**`.
- **Borrado a las 24 horas.** `GuestCleanup` corre al arrancar y cada hora (`@Scheduled`) y borra
  con un solo `DELETE` los invitados con más de 24 horas. Sus intentos, palabras, repasos y
  sesiones se van con ellos porque todas las tablas apuntan a `users` con `ON DELETE CASCADE`.
- **Límite por IP.** Un `RateLimitFilter` propio para `/api/auth/guest`: 10 invitados por hora y
  por IP (`GUESTS_PER_HOUR`). Cada filtro marca la petición con su propio nombre; si no,
  `OncePerRequestFilter` saltaría este porque antes ha pasado el de `/api/auth/`.
- **Registro cerrado.** `REGISTRATION_ENABLED` vale `false` por defecto y el frontend ya no tiene
  pantalla de registro (`/register` lleva a `/login`). El login queda para la cuenta del dueño.
