# SPEC — English Dictation App (nombre provisional: **ListenUp**)

> Documento de especificación para que un agente de IA (Fable 5.2) construya el proyecto completo.
> Autor: Renzo Povis — estudiante de 2º DAM.
>
> **Nota de la demo pública:** este es el enunciado original del proyecto. La demo cambia tres
> cosas: las escenas son propias y las lee la voz del navegador, no hay registro (se entra como
> invitado) y el plan de trabajo (`docs/PLAN.md`) no se publica.
> Idioma del código, commits y UI: **inglés**. Comentarios explicativos y `docs/EXPLICACION.md`: **español**.

---

## 0. Reglas para el agente (LEER PRIMERO)

1. **Antes de escribir código**, lee todo este documento y crea `docs/PLAN.md` con:
   - Estructura de carpetas propuesta.
   - Lista de fases (ver sección 12) con las tareas de cada una.
   - Dudas o decisiones que necesites que yo confirme.
   Después **para y espera mi OK**.
2. Trabaja **por fases**. Al terminar cada fase:
   - Todo compila y los tests pasan.
   - Haz un commit con mensaje claro en inglés (`feat: ...`, `fix: ...`, `test: ...`).
   - Resume en 5–10 líneas qué has hecho y qué viene después.
3. **No inventes datos que no puedas verificar** (por ejemplo IDs de vídeos de YouTube). Usa los datos semilla indicados en la sección 9 y deja claro qué hay que rellenar a mano.
4. Nunca subas secretos al repositorio: usa `.env` (ignorado por git) + `.env.example`.
5. Código limpio: sin código muerto, sin `console.log`/`System.out` de depuración, nombres claros, funciones cortas.
6. Al final, escribe `docs/EXPLICACION.md` en español explicando la arquitectura y las partes importantes del código **como si me preparases para una entrevista de trabajo** (ver sección 13).

---

## 1. Objetivo

Web para **practicar el listening en inglés mediante dictados**:
el usuario ve un clip corto de vídeo (de YouTube, incrustado), escribe lo que oye y la app le corrige palabra por palabra, le da pistas y guarda su progreso.

Objetivos secundarios:
- Proyecto de **portfolio** para buscar trabajo (Spring Boot + React, bien estructurado, con tests y Docker).
- Que yo mismo lo use cada día para aprender inglés.

---

## 2. Usuarios y roles

| Rol | Qué puede hacer |
|-----|-----------------|
| **Invitado** | Probar 3 clips de demo sin registrarse (no se guarda progreso). |
| **USER** | Hacer dictados, ver su progreso, repasar errores, guardar vocabulario. |
| **ADMIN** | Todo lo anterior + crear/editar/borrar clips, colecciones y palabras de ayuda. |

---

## 3. Fuentes de vídeo y aspectos legales (IMPORTANTE)

- **No se descarga ni se aloja ningún vídeo.** Solo se **incrustan vídeos de YouTube** con la **YouTube IFrame Player API**, usando `videoId`, `startSeconds` y `endSeconds`.
- Cada clip guarda su **fuente** (`sourceName`, `sourceUrl`) y se muestra en la UI ("Source: ...").
- Fuentes recomendadas para los datos reales: canales oficiales de YouTube de **VOA Learning English**, **TED / TED-Ed**, BBC Learning English, y tráileres/clips oficiales publicados por los propios estudios.
- La **transcripción** (frase correcta) la escribe el ADMIN a mano en el panel. No se hace scraping de subtítulos de YouTube.

---

## 4. Funcionalidades

### 4.1 MVP (obligatorio)

**Dictado (pantalla principal)**
- Reproductor de YouTube que reproduce **solo el fragmento** `[start, end]` del clip.
- Botones: ▶ **Play**, 🔁 **Replay**, 🐢 **Slow** (velocidad 0.75 y 0.5 con `setPlaybackRate`), ⏪ **Repetir últimos 2 s**.
- Atajos de teclado: `Ctrl+Espacio` = replay, `Enter` = comprobar, `Ctrl+→` = siguiente clip.
- Caja de texto donde el usuario escribe lo que oye.
- **Palabras de ayuda** (hints): 2–3 palabras del clip mostradas bajo el vídeo. Botón "Más ayuda" que revela la siguiente palabra (penaliza puntos).
- Botón **Check** → muestra la corrección palabra a palabra (ver 4.3).
- Botón **Show answer** → muestra la frase completa (cuenta como fallo).
- Al acertar (o mostrar respuesta), botón **Next**.

**Catálogo**
- Lista de **colecciones** (ej.: "Everyday phrases", "Movie trailers", "TED talks", "VOA news").
- Cada clip tiene **nivel CEFR** (A1, A2, B1, B2, C1) y **acento** (US, UK, otro).
- Filtros por nivel, colección y acento.

**Usuarios**
- Registro e inicio de sesión (email + contraseña).
- Progreso guardado: clips completados, aciertos, intentos.

**Panel de administración**
- CRUD de clips: pegar URL de YouTube → la app extrae el `videoId` automáticamente.
- Previsualizar el fragmento con los segundos de inicio y fin antes de guardar.
- Editar transcripción, hints, nivel, acento, colección y fuente.

### 4.2 Funciones extra (fase 2, después del MVP)

- **Repaso de errores (repetición espaciada):** los clips fallados vuelven a aparecer al cabo de 1, 3, 7 y 14 días (algoritmo tipo Leitner sencillo con 5 cajas).
- **Vocabulario personal:** al hacer clic en una palabra de la corrección se puede guardar en "Mis palabras" con su traducción al español (la escribe el usuario o la sugiere la IA si está activada).
- **Palabra poco común del día:** en la home aparece una palabra poco común en inglés con su significado, un ejemplo y el clip donde sale (si existe).
- **Estadísticas:** racha de días seguidos (streak), precisión media, palabras que más fallo, gráfico de progreso por semana.
- **Puntuación y XP:** puntos por clip según precisión, ayudas usadas y repeticiones.
- **Modo examen:** 10 clips seguidos sin ayudas y una nota final con nivel estimado (orientativo, no oficial).
- **Modo oscuro.**

### 4.3 Corrección de la respuesta (lógica clave)

No se usa IA para corregir. Se hace con un algoritmo propio, en el **backend**, con tests:

1. **Normalizar** ambos textos:
   - Minúsculas, quitar puntuación (`.,!?;:"`), espacios múltiples → uno.
   - Unificar apóstrofos (`’` → `'`).
   - **Contracciones equivalentes**: `I'm` = `I am`, `don't` = `do not`, `it's` = `it is`, `gonna` = `going to`, `wanna` = `want to`, etc. (tabla configurable en una clase `ContractionMap`).
   - Números: `2` = `two` (del 0 al 20 como mínimo).
2. **Alinear palabra a palabra** con distancia de edición a nivel de palabra (Levenshtein / Needleman-Wunsch). Cada palabra queda marcada como:
   - `CORRECT` (verde)
   - `MISSPELLED` (naranja): distancia de letras ≤ 1 en palabras de ≤ 5 letras o ≤ 2 en palabras más largas → "casi bien".
   - `WRONG` (rojo): palabra incorrecta.
   - `MISSING` (gris tachado): faltaba esta palabra.
   - `EXTRA` (rojo tachado): el usuario escribió una palabra que no estaba.
3. **Precisión** = palabras correctas / total de palabras de la frase correcta (`MISSPELLED` cuenta 0.5).
4. El clip se considera **superado** con precisión ≥ 90 %.

La respuesta de la API devuelve la lista de tokens con su estado para que el frontend los pinte.

### 4.4 IA opcional (desactivada por defecto)

- Variable `AI_ENABLED=false` por defecto. Si está en `true`, usa la API de Anthropic con un modelo pequeño y barato (**Claude Haiku 5.5**, `claude-haiku-5-5`), configurable en `.env`.
- Usos:
  1. **"Explain my mistake"**: explica en español, en 1–2 frases, por qué una palabra estaba mal (ej.: confundir *their/there*).
  2. **Sugerir traducción** al guardar una palabra en vocabulario.
- Todo lo de IA debe estar detrás de una interfaz (`AiService`) con una implementación `NoAiService` que devuelve un mensaje neutro, para que la app funcione perfecta sin clave.
- Límite de uso por usuario y día (ej.: 30 llamadas) para no gastar dinero.

---

## 5. Stack tecnológico

**Backend**
- Java 21, **Spring Boot 3** (Web, Data JPA, Security, Validation).
- **PostgreSQL 16**.
- **Flyway** para migraciones.
- **JWT** para autenticación (access token 15 min + refresh token 7 días en cookie httpOnly).
- Contraseñas con **BCrypt**.
- Documentación de la API con **springdoc-openapi** (Swagger UI en `/swagger-ui.html`).
- Maven.

**Frontend**
- **React 18 + Vite + TypeScript**.
- **React Router**, **TanStack Query** para llamadas a la API.
- **Tailwind CSS**.
- Gráficos: **Recharts**.

**Infra**
- **Docker Compose** con 3 servicios: `db`, `backend`, `frontend`.
- Un solo comando para arrancar todo: `docker compose up --build`.

**Tests**
- Backend: **JUnit 5**, Mockito, **Testcontainers** (PostgreSQL) para tests de integración.
- Frontend: **Vitest** + React Testing Library.
- E2E (fase final, opcional): **Playwright** con el flujo "registrarse → hacer un dictado → ver progreso".

---

## 6. Estructura de carpetas (orientativa)

```
english-dictation/
├── SPEC.md
├── README.md
├── docker-compose.yml
├── .env.example
├── docs/
│   ├── PLAN.md
│   ├── EXPLICACION.md
│   └── screenshots/
├── backend/
│   ├── pom.xml
│   └── src/main/java/com/renzo/listenup/
│       ├── auth/          (registro, login, JWT)
│       ├── user/
│       ├── clip/          (clips, colecciones)
│       ├── attempt/       (intentos y corrección)
│       ├── checker/       (normalizador, ContractionMap, alineador)
│       ├── review/        (repetición espaciada)
│       ├── vocabulary/
│       ├── stats/
│       ├── ai/            (AiService, NoAiService, AnthropicAiService)
│       └── common/        (errores, config, seguridad)
└── frontend/
    └── src/
        ├── api/
        ├── components/   (YouTubeClipPlayer, DiffView, HintBar...)
        ├── pages/        (Home, Dictation, Collections, Progress, Vocabulary, Admin, Login, Register)
        ├── hooks/
        └── types/
```

Organización del backend **por funcionalidad** (package-by-feature), no por capas sueltas.

---

## 7. Modelo de datos

```
users
  id (uuid, PK), email (unique), password_hash, display_name,
  role (USER|ADMIN), created_at

collections
  id, name, description, cover_emoji, sort_order

clips
  id, collection_id (FK), youtube_video_id, start_seconds (decimal),
  end_seconds (decimal), transcript (text), level (A1..C1),
  accent (US|UK|OTHER), source_name, source_url,
  created_at, updated_at

clip_hints
  id, clip_id (FK), word, position (orden de aparición)

attempts
  id, user_id (FK), clip_id (FK), user_answer (text),
  accuracy (decimal 0-1), passed (bool), hints_used (int),
  replays (int), answer_shown (bool), created_at

review_items          (repetición espaciada)
  id, user_id, clip_id, box (1..5), next_review_at
  UNIQUE(user_id, clip_id)

vocabulary
  id, user_id, word, translation, example_sentence, clip_id (nullable),
  created_at
  UNIQUE(user_id, word)

word_of_the_day
  id, word, meaning_es, example_en, date (unique)

ai_usage
  user_id, date, calls  (PK compuesta user_id+date)
```

Validaciones: `end_seconds > start_seconds`, duración del clip entre 1 y 20 s, `transcript` no vacío y ≤ 300 caracteres.

---

## 8. API REST (orientativa)

| Método | Ruta | Rol | Descripción |
|--------|------|-----|-------------|
| POST | `/api/auth/register` | público | Registro |
| POST | `/api/auth/login` | público | Login → access token |
| POST | `/api/auth/refresh` | público (cookie) | Nuevo access token |
| POST | `/api/auth/logout` | USER | Cierra sesión |
| GET | `/api/collections` | público | Lista colecciones |
| GET | `/api/clips?collection=&level=&accent=&page=` | público | Lista clips (sin transcripción) |
| GET | `/api/clips/{id}` | público | Datos del clip **sin la transcripción** |
| GET | `/api/clips/demo` | público | 3 clips de demo |
| GET | `/api/clips/next?collection=` | USER | Siguiente clip recomendado |
| POST | `/api/clips/{id}/check` | público* | Body `{answer, hintsUsed, replays}` → tokens + precisión |
| POST | `/api/clips/{id}/reveal` | público* | Devuelve la transcripción (cuenta como fallo) |
| GET | `/api/review/today` | USER | Clips para repasar hoy |
| GET/POST/DELETE | `/api/vocabulary` | USER | Mi vocabulario |
| GET | `/api/stats/me` | USER | Racha, precisión, palabras más falladas, progreso semanal |
| GET | `/api/word-of-the-day` | público | Palabra poco común del día |
| POST | `/api/ai/explain` | USER | Explicación de un error (si AI_ENABLED) |
| CRUD | `/api/admin/clips`, `/api/admin/collections` | ADMIN | Gestión |

\* Si el usuario está logueado, se guarda el intento; si es invitado, solo se corrige.

**Importante:** la transcripción **nunca** se envía al frontend antes de `check` (si acierta) o `reveal`, para que no se pueda hacer trampa mirando la red.

Errores con formato uniforme (`ProblemDetail` de Spring): `{type, title, status, detail}`.

---

## 9. Datos semilla

- Usuario ADMIN creado al arrancar desde variables de entorno (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). Si no existen, no se crea.
- 4 colecciones vacías: *Everyday phrases*, *Movie trailers*, *TED talks*, *VOA Learning English*.
- **No inventes IDs de YouTube.** Crea un archivo `backend/src/main/resources/seed/clips.example.json` con 3 clips de ejemplo usando `"youtube_video_id": "REPLACE_ME"` y explica en el README cómo rellenarlo o cómo añadir clips desde el panel de admin.
- 30 palabras poco comunes para `word_of_the_day` (ej.: *serendipity, bespoke, overkill, scaffold, cumbersome, ubiquitous...*) con significado en español y una frase de ejemplo.

---

## 10. Diseño de la interfaz

- Estilo limpio y moderno, **mobile-first** (que se pueda usar en el móvil).
- Pantalla de dictado centrada: vídeo arriba → hints → caja de texto grande → botones.
- Colores de corrección accesibles (no depender solo del color: añadir subrayado/tachado e iconos).
- Modo claro y oscuro.
- Textos de la UI en **inglés sencillo** (es una app para practicar inglés).
- Estados vacíos, de carga y de error bien diseñados (no pantallas en blanco).

---

## 11. Seguridad y calidad

- Validación de todos los inputs (Bean Validation) y límite de longitud de la respuesta (500 caracteres).
- CORS solo para el origen del frontend.
- Rate limiting básico en `/api/auth/*` y `/api/ai/*`.
- Rutas `/api/admin/**` protegidas por rol.
- Nada de secretos en el código; `.env.example` con todas las variables documentadas.
- Cobertura de tests razonable en la lógica importante: **el módulo `checker` debe tener ≥ 90 %** con casos como contracciones, números, puntuación, palabras de más/de menos y frases vacías.
- Linter/formato: Checkstyle o Spotless en backend, ESLint + Prettier en frontend.

---

## 12. Fases de desarrollo

1. **Fase 0 – Plan:** `docs/PLAN.md` y esperar OK.
2. **Fase 1 – Esqueleto:** Docker Compose, backend Spring Boot vacío con health check, frontend Vite, conexión a PostgreSQL, Flyway, README inicial.
3. **Fase 2 – Corrector:** módulo `checker` con todos sus tests (sin base de datos).
4. **Fase 3 – Clips y colecciones:** entidades, migraciones, API pública, panel de admin básico.
5. **Fase 4 – Pantalla de dictado:** reproductor de YouTube por fragmentos, hints, check, diff de colores, atajos de teclado.
6. **Fase 5 – Usuarios:** registro, login JWT, guardar intentos, progreso.
7. **Fase 6 – Extras:** repaso espaciado, vocabulario, palabra del día, estadísticas, XP, modo examen.
8. **Fase 7 – IA opcional:** `AiService`, explicación de errores, límite diario.
9. **Fase 8 – Pulido:** modo oscuro, responsive, tests E2E, capturas en `docs/screenshots/`, README final, `docs/EXPLICACION.md`.

---

## 13. Documentación final

**README.md** (en inglés, para GitHub/LinkedIn):
- Qué es la app (2–3 frases) + captura/GIF.
- Funcionalidades.
- Stack.
- Cómo arrancarla (`docker compose up --build`) y cómo añadir clips.
- Cómo ejecutar los tests.
- Decisiones técnicas destacadas (corrector propio, sin hosting de vídeos, IA opcional).

**docs/EXPLICACION.md** (en español, para mí):
- Diagrama sencillo de la arquitectura (Mermaid).
- Recorrido de una petición completa: desde que pulso "Check" hasta que veo los colores.
- Cómo funciona el algoritmo de corrección, con un ejemplo paso a paso.
- Cómo funciona el login con JWT y refresh token.
- Cómo funciona la repetición espaciada.
- **10 preguntas de entrevista** que me podrían hacer sobre este proyecto, con una respuesta corta para cada una.

---

## 14. Criterios de aceptación (definición de "terminado")

- [ ] `docker compose up --build` arranca todo sin errores en Windows.
- [ ] Un invitado puede hacer los 3 dictados de demo.
- [ ] Un usuario puede registrarse, hacer dictados y ver su progreso al volver a entrar.
- [ ] El corrector acepta `I'm` = `I am` y marca bien palabras que faltan, sobran o están mal escritas.
- [ ] El reproductor se para solo en `end_seconds` y la función "Slow" funciona.
- [ ] El ADMIN puede pegar una URL de YouTube, ajustar los segundos, previsualizar y guardar un clip.
- [ ] La transcripción no aparece en la respuesta de la API antes de acertar o pulsar "Show answer".
- [ ] La app funciona igual con `AI_ENABLED=false`.
- [ ] Todos los tests pasan.
- [ ] README y `docs/EXPLICACION.md` completos.
