# ListenUp (public demo)

**Live demo:** https://listenup-demo.vercel.app (the first load can take about a minute while the free server wakes up)

Practice English listening with short everyday scenes. Each line is read aloud by your browser's
voice; you type it on its blanks (one dash per letter) and get every word corrected.

This is a **demo with its own content**: the four scenes were written for it, there are no clips
from TV series and no videos from other people. Visitors try everything with one click as a
**guest**, with no email and no password; a guest and all their data are deleted after 24 hours.

![Dictation screen](docs/screenshots/02-dictation.png)

| Landing page | Progress | Dark mode | Mobile |
| --- | --- | --- | --- |
| ![Landing page](docs/screenshots/01-landing.png) | ![Progress](docs/screenshots/03-progress.png) | ![Dark mode](docs/screenshots/04-dark-mode.png) | ![Mobile](docs/screenshots/05-mobile.png) |

| Scenes | Today's plan | Grammar |
| --- | --- | --- |
| ![Scenes](docs/screenshots/06-clips.png) | ![Today's plan](docs/screenshots/07-today.png) | ![Grammar](docs/screenshots/08-grammar.png) |

| Grammar topics | My words | Cards |
| --- | --- | --- |
| ![Grammar topics](docs/screenshots/10-grammar-topics.png) | ![My words](docs/screenshots/09-words.png) | ![Cards](docs/screenshots/11-cards.png) |

## Features

- **Scene by scene, line by line.** Each scene is split into lines. The browser reads one line
  (US or UK voice, at normal or slower speed); you type it, check it, and move on (or skip it).
- **Word-by-word correction** with an in-house checker: correct, almost right, wrong, missing
  and extra words, contractions (`I'm` = `I am`, `gonna` = `going to`) and numbers (`2` =
  `two`). A scene is passed with 90 % accuracy.
- **Try it as a guest.** One click creates a temporary account with a normal role (never admin)
  and the same JWT sessions as everyone else. Guests can use everything: scenes, grammar, sounds,
  cards, exams and progress. They are deleted after 24 hours, and each IP address can create
  only a few per hour.
- **Scene summary:** when you finish a scene you see every part with its sentence, each word
  coloured by how you did and what you typed next to the mistakes.
- **Hints** placed on their blanks, a slow-down button and replay of each line.
- **Spaced review** (Leitner boxes): scenes you miss come back after 1, 3, 7 and 14 days.
- **Dictionary:** click any word of a sentence you have passed (or revealed) to see its meanings
  (from Wiktionary), a link to WordReference and its pronunciation (IPA and real recordings).
- **Sounds:** the English sounds Spanish doesn't have (ship / sheep, think, very / berry, the
  schwa...), how to make each one, the typical mistake and a "which word do you hear?" game.
- **Grammar:** every verb tense, conditionals, modal verbs and more, with short exercises and an
  explanation in Spanish of each answer.
- **Practice exams** in the format of B1 Preliminary, B2 First, EOI B2 and Aptis. The texts and
  questions are written for ListenUp; they are **not official exams** and the project has no
  connection with Cambridge University Press & Assessment, the British Council or the Escuelas
  Oficiales de Idiomas.
- **My words, cards, stats:** save words with their translation, review them as flashcards, and
  follow your streak, XP and most-missed words.
- **Admin panel** (owner only): add scenes read by the browser's voice, or clips from a YouTube
  link with the timing of each line adjusted by ear.
- Dark mode, mobile-friendly layout, smooth animations (off with "reduce motion").

## Tech stack

| Part | Technology |
| --- | --- |
| Backend | Java 21, Spring Boot 3 (Web, Data JPA, Security, Validation, Scheduling), Flyway, PostgreSQL 16 |
| Security | JWT access tokens (Spring OAuth2 resource server) + rotating refresh tokens in an httpOnly cookie, BCrypt, rate limiting |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS 4, React Router, TanStack Query, Recharts |
| Audio | Web Speech API (browser voices); YouTube IFrame Player API for optional video clips |
| Infra | Docker Compose: `db`, `backend`, `frontend` (nginx serves the app and proxies `/api`) |
| Tests | JUnit 5 + Mockito + Testcontainers, Vitest + Testing Library, Playwright |

## Technical highlights

- **Own answer checker, no AI.** Both texts are normalized (case, punctuation, apostrophes,
  contractions, numbers) and aligned word by word with a dynamic-programming edit distance, like
  Needleman–Wunsch on words. Its package has a 90 % test coverage gate in the build.
- **Anti-cheat API design.** For video clips the public DTO has no transcript at all: only the
  *shape* of each line (`___'_ ____?`). Voice scenes have to send the text of each line, because
  the browser's voice needs it to read it aloud: that is the trade-off of the demo.
- **Guests on the same session system.** `POST /api/auth/guest` creates a `USER` with a random,
  forgotten password and starts a normal session. A scheduled job deletes guests older than 24
  hours in one `DELETE`; their data goes with them through `ON DELETE CASCADE`.
- **Sessions done properly.** A 15-minute JWT kept in memory (never in `localStorage`) and a
  7-day refresh token in an `httpOnly`, `SameSite=Strict` cookie, stored hashed and rotated on
  every use, so logging out really invalidates it.
- **Deny by default.** Every endpoint is closed unless `SecurityConfig` opens it.
- **Real database in tests.** Integration tests run against PostgreSQL in a container
  (Testcontainers), with the same Flyway migrations as production.

## Run it

You only need [Docker Desktop](https://www.docker.com/products/docker-desktop/).

1. Create your local configuration (`.env` is ignored by git):

   ```bash
   cp .env.example .env
   ```

   Open `.env` and set your own `POSTGRES_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and
   `JWT_SECRET` (at least 32 random characters, e.g. from `openssl rand -base64 48`).

2. Start everything:

   ```bash
   docker compose up --build
   ```

| What | URL |
| --- | --- |
| App | http://localhost:3000 (press **Try it as a guest**) |
| Admin panel | http://localhost:3000/admin (owner sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`) |
| Health check | http://localhost:3000/api/health |
| API docs (Swagger UI) | http://localhost:8080/swagger-ui.html |

Stop it with `Ctrl+C` or `docker compose down` (add `-v` to also delete the database).

The voice depends on the browser and the system: Chrome, Edge and Safari have English voices.

## Practice

1. Press **Play**: the browser reads the first line of the scene.
2. Type it on the blanks. `Space` jumps to the next word, `Backspace` on an empty box goes back.
3. **Check** (or `Enter`). If it is right, **Next part →**. If not, fix it, **Skip →**, or
   **Show answer** for that line only.
4. On the last line, **Finish scene** grades the whole scene, saves your attempt and adds XP.

`Ctrl`+`Space` replays the line and `Ctrl`+`→` goes to the next scene.

## Add scenes

The app starts with **four scenes** written for this demo (A1 to B2, US and UK voices), one of
them a free demo that works without a session. They are loaded from
`backend/src/main/resources/seed/clips.json` the first time the database has no clips.

From the admin panel:

- **New clip:** leave the YouTube link empty for a scene read by the browser's voice, and write
  one line per sentence. With a YouTube link, the clip plays that video instead.
- **Line timings** (video clips only): play each line and nudge its start and end until it
  sounds complete.

If you add video clips, only use videos you have the right to use and always fill in the source.

## Tests

Backend, from `backend/` (Docker must be running for Testcontainers):

```bash
./mvnw verify
```

`verify` runs unit and integration tests (guests included: one click in, no admin panel,
deleted when they expire, limited per IP), checks the code format (Spotless) and fails if the
coverage of the `checker` package drops below 90 %.

Frontend, from `frontend/`:

```bash
npm test
npm run lint
```

End-to-end, from `e2e/`, with the app running in Docker (it uses your installed Chrome):

```bash
npm install
npm test
```

It enters as a guest, does a dictation and checks the progress page, opens the free demo,
checks there is no sign-up and that a guest can't open the admin panel, and takes the exam.
`npm run screenshots` regenerates the images in `docs/screenshots/`.

## Development

Run the parts outside Docker for faster feedback (Java 21 and Node 24):

```bash
docker compose up db
```

Backend, from `backend/` (PowerShell):

```powershell
$env:POSTGRES_USER = "listenup"; $env:POSTGRES_PASSWORD = "<your password>"
$env:JWT_SECRET = "<at least 32 random characters>"
./mvnw spring-boot:run
```

Frontend, from `frontend/` (http://localhost:5173, `/api` is proxied to the backend):

```bash
npm install
npm run dev
```

## Project structure

```
backend/   Spring Boot API, package by feature: auth, user, clip, attempt, checker, review,
           vocabulary, dictionary, grammar, mockexam, wordofday, stats, exam, common
frontend/  React single-page app: pages, components, api, hooks, player, utils
e2e/       Playwright end-to-end tests and screenshot generator
docs/      EXPLICACION.md (architecture, in Spanish), DEPLOY.md, screenshots, grammar generators
```
