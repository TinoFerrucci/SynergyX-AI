<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.png">
  <img src="docs/assets/logo-light.png" width="420" alt="SynergyX-AI">
</picture>

**Autonomous AI team builder for universities, hackathons, and innovation programs.**

[![CI](https://github.com/TinoFerrucci/SynergyX-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/TinoFerrucci/SynergyX-AI/actions/workflows/ci.yml)
![Python 3.12+](https://img.shields.io/badge/Python-3.12%2B-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111827)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-SDK-412991?style=flat-square&logo=openai&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-111827?style=flat-square)](LICENSE)

[Features](#features) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Configuration](#configuration) · [API](#api) · [Development](#development)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/home-dark.png">
  <img src="docs/screenshots/home-light.png" width="100%" alt="SynergyX-AI overview dashboard">
</picture>

SynergyX-AI turns a pool of CVs and a project brief into three distinct, explainable team configurations: **Lean & Efficient** (`$`), **Balanced & Solid** (`$$`), and **All-Star Premium** (`$$$`). Each option assigns project-specific roles, explains why the members work well together, and flags potential skill gaps for teams of 2 to 15 people across five focus modes (`balanced`, `speed`, `quality`, `innovation`, `cost-effective`).

1. **Upload CVs** — Drop PDF or TXT resumes; OpenAI structured outputs extract roles, core technologies, knowledge areas, and seniority into SQLite.
2. **Describe the project** — Enter the project scope, choose team size (2-15), and select a focus mode.
3. **Get 3 teams** — Compare Lean, Balanced, and Premium options side by side with role assignments, synergy reasoning, and skill gaps.

## Features

| Area | What you get |
| --- | --- |
| **Talent Pool** | Upload PDF/TXT CVs, edit extracted roles, technologies, knowledge areas, and seniority, or start immediately with 16 sample profiles in [`backend/synergyx.db`](backend/synergyx.db). |
| **Team Builder** | Generate 3 distinct team options for 2-15 members tuned to `balanced`, `speed`, `quality`, `innovation`, or `cost-effective` focus modes. |
| **Explainability** | Per-member role assignments, synergy explanation, skill gap analysis, and qualitative cost tiers (`Lean` / `Moderate` / `Premium`, `$` / `$$` / `$$$`). |
| **UX** | React 19, Vite 8, TypeScript, Tailwind CSS 4, React Router 7, and Lucide icons, with a persisted light/dark theme. |
| **Reliability** | Strict validation of focus values and generated member IDs (HTTP 502 on unknown IDs) plus clear, actionable OpenAI error messages (`401`, `402`, `429`, `503`). |

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/talent-dark.png">
        <img src="docs/screenshots/talent-light.png" alt="Talent Pool view">
      </picture>
      <br><sub>Talent Pool: upload PDF/TXT CVs and edit structured candidate profiles.</sub>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/projects-dark.png">
        <img src="docs/screenshots/projects-light.png" alt="Team Builder view">
      </picture>
      <br><sub>Team Builder: describe a project, pick size and focus, and compare 3 options.</sub>
    </td>
  </tr>
</table>

## Quick start

| Requirement | Version / Note |
| --- | --- |
| **Python** | 3.12+ |
| **uv** | Python package and virtual environment manager |
| **Node.js** | 20.19+ or 22+ (with `npm`) |
| **OpenAI API key** | Required for CV parsing, embeddings, and team generation |

1. **Configure the backend environment** (copy [`backend/.env.example`](backend/.env.example) and set your key):

   ```bash
   cp backend/.env.example backend/.env
   ```

   `backend/synergyx.db` ships with 16 pre-parsed demo profiles so you can explore the UI right away.

2. **Start both services** with the helper script (checks `uv`/`node`/`npm`, frees ports, installs dependencies, optionally resets/seeds the database, and starts backend `:8000` + frontend `:5173`):

   ```bash
   ./start.sh
   ```

   Or run them manually in two terminals:

   ```bash
   cd backend && uv sync && uv run uvicorn app.main:app --reload
   cd frontend && npm install && npm run dev
   ```

3. **Open the app** at `http://localhost:5173` (interactive API docs at `http://localhost:8000/docs`).

   To seed fresh mock CVs through `/api/upload-cv/` (requires a working `OPENAI_API_KEY`):

   ```bash
   cd backend && uv run python seed_cvs.py --count 8
   ```

## How it works

The backend runs on **FastAPI**, **SQLModel**, **SQLite**, and the **OpenAI Python SDK** managed with **uv** (Python 3.12). Uploaded PDF/TXT resumes are parsed into structured candidate profiles via OpenAI structured outputs. During team generation, if the talent pool exceeds 15 profiles, candidates are embedded with `text-embedding-3-small` and ranked by cosine similarity to the project brief; the top 15 are then sent to the LLM to compose three distinct options whose member IDs are validated against the database before returning.

```mermaid
flowchart LR
    CV["CV upload (PDF / TXT)"] --> Parse["OpenAI structured parse"]
    Parse --> DB["SQLite profile store"]
    Brief["Project brief + size + focus"] --> Rank["Embed and rank top 15 (cosine similarity)"]
    DB --> Rank
    Rank --> Compose["OpenAI composes 3 team options"]
    Compose --> Validate["Validate member IDs"]
    Validate --> Result["Lean, Balanced, and Premium teams"]
```

## Configuration

See [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example) for templates.

| Variable | File | Default | Purpose |
| --- | --- | --- | --- |
| `OPENAI_API_KEY` | `backend/.env` | Required | Authenticates OpenAI requests for CV parsing, embeddings, and matching. |
| `OPENAI_MODEL` | `backend/.env` | `gpt-4.1-mini` | Model used for CV extraction and team composition. |
| `OPENAI_EMBEDDING_MODEL` | `backend/.env` | `text-embedding-3-small` | Embedding model used to pre-rank candidates when more than 15 exist. |
| `DATABASE_URL` | `backend/.env` | `sqlite:///<repo>/backend/synergyx.db` | SQLAlchemy URL; defaults to `synergyx.db` resolved relative to `backend/`. |
| `CORS_ORIGINS` | `backend/.env` | `http://localhost:5173,http://localhost:3000` | Comma-separated list of allowed frontend origins. |
| `VITE_API_URL` | `frontend/.env` | `http://localhost:8000` | Base URL for backend API requests from the React client. |

OpenAI errors are logged server-side and returned as readable HTTP responses: `401` for missing or invalid API keys, `402` for inactive billing or exhausted quota, `429` for rate limits, and `503` for connection failures.

## API

<details>
<summary>API endpoints</summary>

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health check (`status`, `service`). |
| `POST` | `/api/upload-cv/` | Upload a `.pdf` or `.txt` resume, parse with OpenAI, and persist a profile. |
| `GET` | `/api/profiles/` | List talent profiles (`skip`, `limit`). |
| `GET` | `/api/profiles/{profile_id}` | Retrieve a single talent profile. |
| `PUT` | `/api/profiles/{profile_id}` | Update profile name, roles, technologies, knowledge areas, or seniority. |
| `DELETE` | `/api/profiles/{profile_id}` | Delete a talent profile. |
| `POST` | `/api/projects/` | Save a project description and desired team size (`1-20`). |
| `GET` | `/api/projects/` | List saved projects (`skip`, `limit`). |
| `GET` | `/api/projects/{project_id}` | Retrieve a single project. |
| `DELETE` | `/api/projects/{project_id}` | Delete a project. |
| `POST` | `/api/teams/generate-options` | Generate 3 validated team options (`project_description`, `team_size`, `focus`). |

</details>

## Development

Run quality checks locally (matching [`.github/workflows/ci.yml`](.github/workflows/ci.yml)):

```bash
# Backend (FastAPI + SQLModel + pytest + ruff)
cd backend
uv run ruff check app tests
uv run pytest -q

# Frontend (React 19 + Vite 8 + ESLint + Vitest)
cd frontend
npm run lint
npm test
npm run build
```

<details>
<summary>Project structure</summary>

```text
SynergyX-AI/
├── backend/
│   ├── app/
│   │   ├── config.py              # Environment settings (models, DB URL, CORS)
│   │   ├── database.py            # SQLModel engine and session dependency
│   │   ├── main.py                # FastAPI app, CORS, router mounting, health check
│   │   ├── models.py              # UserProfile and Project SQLModel tables
│   │   ├── schemas.py             # Pydantic request/response and OpenAI schemas
│   │   ├── routers/               # talent.py, projects.py, teams.py
│   │   └── services/              # cv_parser.py, matching.py, ai_errors.py
│   ├── tests/                     # pytest suite with mocked OpenAI and temp SQLite DB
│   ├── seed_cvs.py                # CLI script to seed 16 sample CVs via the API
│   ├── synergyx.db                # Preloaded SQLite database with 16 sample profiles
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/            # Layout and UI primitives
│   │   ├── lib/                   # API client, theme provider, utilities, Vitest tests
│   │   └── pages/                 # HomePage, TalentPoolPage, ProjectPage
│   └── .env.example
├── docs/
│   ├── assets/                    # Light and dark wordmarks
│   └── screenshots/               # Overview, Talent Pool, and Team Builder screenshots
├── .github/workflows/ci.yml       # Backend and frontend CI pipeline
├── start.sh                       # One-command local launcher
└── LICENSE
```

</details>

## License

[MIT](LICENSE) © Tino Ferrucci
