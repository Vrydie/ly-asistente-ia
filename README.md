# Ly — AI personal assistant on Telegram (n8n + LLMs)

**Ly** is a personal AI assistant I designed, built and run in production for my own daily life. I talk to it on Telegram by text, voice, photo or PDF, and it organizes my tasks, money, email and calendar, reminds me of things at the right time, and answers complex questions using several AI models.

It runs **17 n8n workflows** on a self-hosted Linux VPS (Docker + Caddy) and has been in daily use since 2026.

> This is a **showcase repository**: it explains the architecture and includes selected pieces of real code. The full project is private because it handles personal data (finances, email, memory), and no keys, IDs or personal data are published here.

*[Versión en español más abajo.](#español)*

---

## What it does

| Area | What Ly does |
|---|---|
| **Capture** | Understands free text, voice notes (Whisper transcription), photos and PDFs (receipts, documents) and turns them into tasks, expenses, income or notes in Notion. |
| **Calendar** | Creates, moves, deletes and repeats Google Calendar events (RRULE); reads the day's agenda from iCal, including recurring and moved events. |
| **Email** | Reads 5 Gmail accounts, summarizes what matters, creates tasks from emails that need action and writes **drafts only** (it never sends on its own). |
| **Money** | Reads bank notification emails over IMAP, logs expenses and income, detects transfers between my own accounts and builds a debt-payment plan twice a month. |
| **Daily rhythm** | 7am brief, 10am sweep, midday check-in, 5pm nudge, 9pm close, weekly review with time blocks on Sunday. A *focus mode* silences the non-urgent ones. |
| **Reminders** | Tasks with a time get a Telegram reminder 5 minutes before. |
| **Deep questions** | A small **multi-agent** setup: Claude Opus splits the question into sub-tasks, DeepSeek "workers" research each one using my data, and Opus writes the final answer. Monthly caps keep the cost under control. |
| **Web search** | Claude Haiku with web search, also with a monthly cap. |
| **Long-term memory** | A "life map" built from 2 years of past conversations plus a weekly memory note, so answers have context. Sensitive sections are never sent to any AI. |
| **Voice replies** | A small Python service turns answers into Telegram voice notes (Edge TTS). |
| **Phone actions** | Queues commands for my Android phone (alarms, file organization, storage cleanup). |
| **Reliability** | An error workflow reports failures to Telegram without spamming; a host-level watchdog checks sites, containers, disk and RAM every 5 minutes; daily backups. |

## Architecture

```
            Telegram (text · voice · photo · PDF)
                          │
                          ▼
      ┌──────────────── n8n (17 workflows) ────────────────┐
      │                                                     │
      │  Whisper (Groq) ── speech to text                   │
      │  DeepSeek ──────── understands and classifies       │
      │  Claude Haiku ──── reads photos/PDFs, web search    │
      │  Claude Opus ───── plans deep questions             │
      │                                                     │
      └──┬──────────┬──────────┬──────────┬────────────┬────┘
         ▼          ▼          ▼          ▼            ▼
      Notion     Google     Gmail ×5    Bank IMAP    Voice service
   (tasks, money, Calendar  (drafts    (expenses)   (Edge TTS, Python)
    notes, memory)          only)
```

- **Infrastructure:** Linux VPS, Docker Compose, Caddy reverse proxy with HTTPS, n8n bound to localhost, containers without Linux capabilities and with memory limits.
- **Deployment as code:** a Node.js script builds every workflow from source files (`nodes/*.js`), creates the Notion databases and n8n credentials, and deploys through the n8n API. It is idempotent: it can run any number of times without duplicating anything.
- **Tests:** a test script runs the Code-node logic locally before each deploy.

## Code in this repository

| File | What it shows |
|---|---|
| [n8n-nodes/captura-opus.js](n8n-nodes/captura-opus.js) | Decides when a question deserves the multi-agent path, with a monthly usage cap stored in workflow static data. |
| [n8n-nodes/captura-repartir.js](n8n-nodes/captura-repartir.js) | Turns Opus's plan into parallel DeepSeek worker requests, with a fallback if the plan fails. |
| [n8n-nodes/captura-archivo.js](n8n-nodes/captura-archivo.js) | Sends a Telegram photo or PDF to Claude Haiku (vision) and extracts receipts or key facts. |
| [n8n-nodes/ical-agenda-hoy.js](n8n-nodes/ical-agenda-hoy.js) | Dependency-free iCal parser: today's events with DAILY/WEEKLY/MONTHLY rules, EXDATE and moved occurrences. |
| [n8n-nodes/recordatorios.js](n8n-nodes/recordatorios.js) | Finds tasks due in the next 5 minutes (runs every 5 minutes). |
| [n8n-nodes/errores-filtrar.js](n8n-nodes/errores-filtrar.js) | Error alerts with de-duplication: the same failure is reported at most once every 3 hours. |
| [servicios/voz/](servicios/voz/) | Python microservice (Edge TTS) that sends voice notes to Telegram, only reachable inside Docker. |
| [servicios/vigia/vigia.sh](servicios/vigia/vigia.sh) | Host watchdog: sites, containers, disk and RAM; alerts only when the state changes. |
| [deploy/docker-compose.example.yml](deploy/docker-compose.example.yml) | Hardened Docker Compose setup for n8n and the voice service. |

Comments and prompts in the code are in Spanish, because Ly talks to me in Spanish.

## Tech stack

n8n · JavaScript / Node.js · Python · Telegram Bot API · Notion API · Google Calendar and Gmail (OAuth) · IMAP · DeepSeek · Groq Whisper · Anthropic Claude (Opus, Haiku) · Edge TTS · Docker · Caddy · Linux VPS · Bash

## Design decisions

- **One thing at a time:** Ly gives a single next action instead of long lists, because that is what actually keeps me on track.
- **Never acts on its own where it matters:** it writes email drafts but never sends; it asks before deleting.
- **Cheap by default, smart when needed:** fast low-cost models for routine work and the strongest model only for questions that need it, with hard monthly caps.
- **Privacy:** keys live only in the server and the local `.env`; the most sensitive memory is never sent to any AI provider.

## Author

**Samuel Vargas Acevedo** — automation and AI developer (n8n, chatbots, JavaScript), bilingual (Spanish/English). GitHub: [Vrydie](https://github.com/Vrydie)

---

## Español

**Ly** es un asistente personal con IA que diseñé, construí y uso a diario. Le hablo por Telegram con texto, notas de voz, fotos o PDF, y organiza mis tareas, plata, correo y agenda, me recuerda las cosas a tiempo y responde preguntas complejas combinando varios modelos de IA.

Corre **17 flujos de n8n** en un VPS Linux propio con Docker y Caddy.

**Qué hace:**
- Captura tareas, gastos, ingresos y notas desde texto, voz, fotos y PDF, y las guarda en Notion.
- Maneja Google Calendar y lee 5 cuentas de Gmail. Solo deja borradores: nunca envía.
- Registra los gastos a partir de los correos del banco y arma un plan quincenal de deudas.
- Tiene un ritmo diario: resumen de las 7am, barrido, mediodía, cierre de la noche y repaso del domingo.
- Responde preguntas difíciles con varios agentes: Claude Opus planifica, varios DeepSeek investigan y Opus responde. Todo con topes de costo mensuales.
- Contesta con notas de voz, avisa cuando algo falla y tiene un vigía del servidor y respaldos diarios.

Este repositorio es una **muestra**: explica la arquitectura y trae partes reales del código. El proyecto completo es privado porque maneja datos personales.
