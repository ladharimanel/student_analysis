# Student Analytics Dashboard

A parent-friendly Progressive Web App (PWA) for tracking student academic performance, built with React, TypeScript, and AI-powered insights.

## Overview

This dashboard was built for student **Chayma** (user ID: 239645) to give parents a clear, easy-to-understand view of their child's academic progress — no technical knowledge required.

## Features

- **Dashboard** — At-a-glance overview with traffic-light status indicators and plain-language summaries
- **Subjects** — Subject-by-subject breakdown with strengths, difficulties, and parent tips
- **Progress** — Semester predictions, weekly practice charts, and stars-over-time history
- **AI Assistant** — Chat with an AI tutor that can generate charts and predict future progress

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS, shadcn/ui |
| Charts | Recharts |
| Routing | Wouter |
| State / Data | TanStack React Query |
| Backend | Node.js, Express, Fastify |
| Database | PostgreSQL (Replit) |
| AI | OpenAI GPT |
| Monorepo | pnpm workspaces |

## Project Structure

```
├── artifacts/
│   ├── student-dashboard/   # React frontend (port 5000)
│   └── api-server/          # Express API server (port 8080)
├── lib/
│   ├── api-client-react/    # Generated React Query hooks
│   └── api-spec/            # OpenAPI spec + codegen
├── attached_assets/         # Student data (CSV / JSON)
└── scripts/                 # Utility scripts
```

## API Endpoints

| Endpoint | Description |
|---|---|
| `GET /api/student/:id/profile` | Student profile info |
| `GET /api/student/:id/scores` | Subject scores |
| `GET /api/student/:id/score-history` | Historical scores over time |
| `GET /api/student/:id/subjects` | Subject details with strengths/difficulties |
| `GET /api/student/:id/weekly-engagement` | Weekly practice activity |
| `GET /api/student/:id/study-time` | Study time distribution |
| `GET /api/student/:id/predictions` | AI semester predictions |
| `POST /api/ai/chat` | AI assistant chat with chart generation |

## Getting Started

### Prerequisites
- Node.js 18+
- pnpm 8+
- PostgreSQL

### Install dependencies
```bash
pnpm install
```

### Run the API server
```bash
pnpm --filter @workspace/api-server run dev
```

### Run the frontend
```bash
pnpm --filter @workspace/student-dashboard run dev
```

The app will be available at `http://localhost:5000`.

## Design Philosophy

The dashboard is designed for **parents, not educators**. Key principles:

- Traffic light colours (green / amber / red) instead of raw numbers
- Plain-language labels ("Going well", "Needs practice", "Needs support")
- Contextual parent tips on every subject card
- AI assistant prompts written from a parent's perspective
- Arabic subject names rendered correctly with RTL support
