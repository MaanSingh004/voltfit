# VoltFit Fitness Tracker - Documentation

This document gives a compact overview of the VoltFit fitness tracking application, including the tech stack, application structure, backend flow, PostgreSQL schema, and setup process.

## Technical Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16 App Router |
| UI | React 19 and Tailwind CSS v4 |
| Backend | Next.js Server Actions |
| Database | PostgreSQL |
| Database driver | `pg` with connection pooling |
| Authentication | Custom email/password auth with HTTP-only session cookies |
| Password hashing | Node.js `crypto.scrypt` |
| Icons | `lucide-react` |
| Charts | `recharts` |

## Project Structure

```text
FitnessSite/
├── app/
│   ├── page.js
│   ├── (auth)/
│   │   ├── login/page.js
│   │   └── register/page.js
│   ├── onboarding/page.js
│   ├── (dashboard)/
│   │   ├── layout.js
│   │   ├── nav.js
│   │   ├── dashboard/
│   │   ├── nutrition/
│   │   ├── workouts/
│   │   ├── coach/
│   │   └── analytics/
│   ├── actions/
│   │   ├── auth.js
│   │   ├── onboarding.js
│   │   ├── meals.js
│   │   ├── workouts.js
│   │   ├── habits.js
│   │   ├── weight.js
│   │   └── chat.js
│   ├── components/ui.js
│   ├── globals.css
│   └── layout.js
├── lib/
│   ├── db.js
│   └── validation.js
├── scripts/
│   └── init-db.mjs
├── API_DOCUMENTATION.md
├── WORKFLOW_DOCUMENTATION.md
├── README.md
└── package.json
```

## Backend Overview

VoltFit uses Next.js Server Actions as the backend layer. Client forms call server actions directly for registration, login, onboarding, meal logging, workout logging, water tracking, habit tracking, weight check-ins, and coach chat messages.

Each protected action follows this flow:

1. Read the current session cookie.
2. Verify the session in PostgreSQL.
3. Validate the submitted input.
4. Read or write only records owned by the logged-in user.
5. Return a success response or a clean error message.
6. Revalidate the relevant dashboard pages.

## PostgreSQL Schema

```mermaid
erDiagram
    users ||--o| profiles : "has profile"
    users ||--o{ sessions : "has sessions"
    users ||--o{ meals : "logs meals"
    users ||--o{ workouts : "logs workouts"
    users ||--o{ habits : "tracks habits"
    users ||--o{ water_logs : "logs water"
    users ||--o{ weight_logs : "checks weight"
    users ||--o{ chat_messages : "uses coach"

    users {
        TEXT id PK
        TEXT name
        TEXT email UK
        TEXT password_hash
        INTEGER onboarding_completed
        NUMERIC weight_target
        INTEGER calorie_target
        INTEGER water_target
        NUMERIC sleep_target
        TIMESTAMPTZ created_at
    }

    profiles {
        TEXT user_id PK
        TEXT gender
        INTEGER age
        NUMERIC height
        NUMERIC weight
        TEXT activity_level
        TEXT goal
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    meals {
        TEXT id PK
        TEXT user_id FK
        TEXT type
        TEXT name
        INTEGER calories
        NUMERIC protein
        NUMERIC carbs
        NUMERIC fat
        TEXT date
        TIMESTAMPTZ created_at
    }

    workouts {
        TEXT id PK
        TEXT user_id FK
        TEXT type
        INTEGER duration_mins
        INTEGER calories_burned
        TEXT intensity
        TEXT notes
        TEXT date
        TIMESTAMPTZ created_at
    }

    habits {
        TEXT id PK
        TEXT user_id FK
        TEXT name
        INTEGER is_completed
        TEXT date
        TIMESTAMPTZ created_at
    }

    water_logs {
        TEXT id PK
        TEXT user_id FK
        INTEGER amount_ml
        TEXT date
        TIMESTAMPTZ created_at
    }

    weight_logs {
        TEXT id PK
        TEXT user_id FK
        NUMERIC weight
        TEXT date
        TIMESTAMPTZ created_at
    }

    chat_messages {
        TEXT id PK
        TEXT user_id FK
        TEXT sender
        TEXT content
        TIMESTAMPTZ created_at
    }
```

## Core Server Actions

| File | Purpose |
| --- | --- |
| `app/actions/auth.js` | Registration, login, logout, session lookup, password hashing |
| `app/actions/onboarding.js` | Profile setup and target calculation |
| `app/actions/meals.js` | Meal, macro, calorie, and water entry creation |
| `app/actions/workouts.js` | Workout logging and calorie-burn estimation |
| `app/actions/habits.js` | Daily habit creation, toggling, and deletion |
| `app/actions/weight.js` | Weight check-ins and latest weight lookup |
| `app/actions/chat.js` | Coach chat history and context-aware plain-text replies |

## Setup

Create `.env.local`:

```bash
DATABASE_URL=postgresql://postgres:<password>@localhost:5432/voltfit
```

Install dependencies and initialize PostgreSQL tables:

```bash
npm install
npm run db:init
npm run dev
```

Open the app:

```text
http://localhost:3000
```

## Quality Checks

Before deployment, run:

```bash
npm run lint
npm run build
```

VoltFit is designed as a completed full-stack fitness tracker with a public landing page, secure authentication, protected dashboard routes, PostgreSQL persistence, validation, and deploy-ready project scripts.
