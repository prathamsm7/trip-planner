# Safar AI

Safar is a chat trip planner. You describe a trip, the assistant saves the facts it has, and it fills the results panel with research, weather, flights, trains, hotels, and a day plan.

## Features

- One chat for the whole trip. The assistant asks when a required fact is missing.
- Trip facts: origin, destination, dates, travellers, budget, style, and notes.
- Destination research: overview, areas, and tips.
- Weather for the saved destination when dates or a month are known. Shown on the itinerary.
- Flights, including one way and return. The user can name airports or let the search pick them.
- Trains in two steps: find station codes, then search those codes.
- Hotels, with optional stay type, budget, and area.
- Pick a saved flight, train, or hotel from the results.
- Build a day plan, then change a specific activity.
- Ask about the saved trip, including a day, a selection, the weather, or the research.
- Look up a trip fact that is not saved yet, such as a visa rule, opening hours, or a local event.
- Live progress while a tool runs.
- A sidebar of saved trips when Postgres is configured.
- Safety checks on the user message, the assistant reply, and tool text.
- A DeepEval suite that scores real conversation dataset.

## What is working

- Local app: frontend at `http://localhost:3000`, API at `http://localhost:8000`.
- Frontend on Vercel. Backend on Render.
- `API_URL` is read by the Next.js server and used to forward `/api`. It has no `NEXT_PUBLIC_` prefix.
- Chat turns stream over server-sent events.
- Flights and hotels come from SerpAPI. Weather and open web facts come from Tavily. Trains come from RailCore after a station lookup.
- Trip state is stored in Postgres when `DATABASE_URL` or `CHECKPOINT_POSTGRES_URL` is set. Without that, state stays in memory and is lost when the API process restarts.
- Bus and car search are not available. The assistant says so instead of inventing those results.
- Messages that are not about a trip, including news, jailbreaks, abuse, and past dates, are refused before a search starts.
- DeepEval cases cover chat, the trip brief, weather, stays, flights, trains, web lookup, the day plan, and guardrails.

## Safety

The check runs before the trip agent, and again on the reply and on text coming back from a tool.

- Emails, card numbers, and API keys are removed by pattern. Those values have a fixed shape.
- A small model labels everything else: allow, jailbreak, profanity, toxic language, or unsafe content.
- A blocked user message gets a short refusal and no tools run.
- A blocked tool result is replaced with "I could not use that source."
- Normal trip edits stay allowed. "Ignore the previous dates" is a change to the trip, not a jailbreak.

## Evals

DeepEval runs one case file against the live supervisor and scores the trace.

```bash
cd app/backend
uv run python tests/evals/eval_travel.py
```

Point the import at the top of `tests/evals/eval_travel.py` to the case file you want. The files in `tests/evals/cases/` are `chat`, `trip`, `weather`, `stays`, `flights`, `trains`, `web`, `plan`, and `guardrails`.

Each case has the user message, the tools that should run, and what the reply should do. The judge scores:

- whether the task was actually finished, including an honest "nothing found"
- whether the tool loop was direct
- whether the plan matched the request and the agent followed that plan
- whether the tool names, order, and arguments were right
- whether the reply agrees with the expected answer

Results are uploaded to Confident AI when `CONFIDENT_API_KEY` is set.

## Stack

- Frontend: Next.js 15, React 19, TypeScript, Tailwind CSS
- Backend: Python 3.12, FastAPI, LangGraph
- Models: OpenAI for the supervisor, planning, and small extraction steps
- Data: SerpAPI, Tavily, RailCore, Postgres

## Project structure

```text
trip-planner/
├── .env                          # API keys. Also accepted at app/.env or app/backend/.env
├── app/
│   ├── backend/src/safar_api/
│   │   ├── agents/               # Supervisor and one tool per feature
│   │   ├── api/                  # Routes and the SSE stream
│   │   ├── services/             # LLM, SerpAPI, Tavily, RailCore
│   │   └── trip/                 # Brief, results, Postgres checkpoints
│   └── frontend/                 # Next.js chat and results panel
└── README.md
```

## Setup

Install [uv](https://docs.astral.sh/uv/getting-started/installation/), Node.js 18+, and npm 9+.

```bash
cp app/.env.example .env
cp app/frontend/.env.local.example app/frontend/.env.local
```

The app reads these names. `app/.env.example` still lists `LLM_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and `OPENAI_FLIGHT_MODEL`, and a local `.env` may also contain `GROQ_API_KEY` or `LANGSEARCH_API_KEY`. None of those are read.

Required:

| Name | Used for |
| --- | --- |
| `OPENAI_API_KEY` | Supervisor, planning, extraction, and the safety classifier |
| `SERPAPI_API_KEY` | Flights, hotels, and destination research |

Needed for that feature:

| Name | Used for |
| --- | --- |
| `TAVILY_API_KEY` | Weather and open trip facts |
| `RAILCORE_API_KEY` | Train search after station codes are known |
| `DATABASE_URL` | Postgres checkpoints and the saved-trip list. `CHECKPOINT_POSTGRES_URL` is the same connection under another name. With neither, state stays in memory |
| `GOOGLE_API_KEY` | Loaded for a Gemini judge. The current eval script scores with `EVALS_MODEL` and does not read this key yet |
| `CONFIDENT_API_KEY` | Upload eval runs to Confident AI |
| `CONFIDENT_OTEL_ENDPOINT` | Confident AI trace endpoint |

Models. Each has a default in code when the variable is unset:

| Name | Default | Used for |
| --- | --- | --- |
| `OPENAI_ORCHESTRATOR_MODEL` | `gpt-6-luna` | Supervisor, the model that chooses tools |
| `OPENAI_SECONDARY_MODEL` | `gpt-4o-mini` | Itinerary, research, web answers, trip questions |
| `OPENAI_WEATHER_MODEL` | `gpt-4o-mini` | Weather extraction, airport extraction, chat summary, safety label |
| `EVALS_MODEL` | `gpt-4o-mini` | DeepEval judge |

Tracing. Off unless `LANGSMITH_TRACING` is true and a key is set:

| Name | Used for |
| --- | --- |
| `LANGSMITH_TRACING` | Turn LangSmith on |
| `LANGSMITH_API_KEY` | LangSmith key |
| `LANGSMITH_PROJECT` | Project name. Default `trip planner` |
| `LANGSMITH_ENDPOINT` | Default `https://api.smith.langchain.com` |

Tuning. Safe to leave unset:

| Name | Default | Used for |
| --- | --- | --- |
| `CORS_ORIGINS` | local frontend origins | Browsers that call the API directly. The Next.js rewrite does not need this |
| `AGENT_MAX_STEPS` | `10` | Most model calls in one turn |
| `SERPAPI_TIMEOUT_S` | `45` | SerpAPI request timeout |
| `AGENT_TOOL_OBSERVATION_CHARS` | `4000` | How much of a tool result the model sees |
| `AGENT_SUMMARIZE_AFTER_MESSAGES` | `24` | When older chat is summarized |
| `AGENT_SUMMARIZE_KEEP_MESSAGES` | `10` | How many recent messages stay in full |
| `AGENT_CLEAR_TOOLS_TRIGGER_TOKENS` | `12000` | When old tool results are cleared |
| `AGENT_CLEAR_TOOLS_KEEP` | `3` | How many recent tool results stay |

Frontend `app/frontend/.env.local`:

```env
API_URL=http://localhost:8000
```

Run both apps:

```bash
cd app
npm install
npm run install:all
npm run dev
```

- App: http://localhost:3000
- API: http://localhost:8000
- API docs: http://localhost:8000/docs

From `app/`: `npm run dev:api` starts only the API, and `npm run dev:web` starts only the frontend.

## Deployment

- Frontend on Vercel, root directory `app/frontend`, framework Next.js.
- Backend on Render, root directory `app/backend`.
  - Build: `pip install uv && uv sync --frozen --no-dev`
  - Start: `uv run uvicorn safar_api.main:app --host 0.0.0.0 --port $PORT`
- On Vercel, set `API_URL` to the Render URL. Do not prefix it with `NEXT_PUBLIC_`. Redeploy after changing it.
- On Render, set the same backend keys as local, including `DATABASE_URL` if trips should survive a restart.

## API

- `GET /api/health`
- `POST /api/threads`
- `GET /api/threads/{thread_id}`
- `GET /api/trips`
- `DELETE /api/threads/{thread_id}`
- `POST /api/threads/{thread_id}/messages` streams one chat turn
- `PATCH /api/threads/{thread_id}/selections`
