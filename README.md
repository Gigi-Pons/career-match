# NFL Yardage Over/Under

A free-to-play prediction game where players pick **over** or **under** on NFL player yardage each week.

**Stack (planned):** TypeScript, Node.js, PostgreSQL, React

---

## Game Rules v1.0

**Format:** Free-to-play prediction game  
**Mechanic:** Over/under on player yardage  
**Audience:** Designed for girls; open to everyone

### 1. Overview

Each NFL week, you make **3 picks**: choose **3 different players**, and for each one decide **OVER** or **UNDER** a **yardage line** we provide.

After their real games finish, we compare actual yards to the line. Each correct pick earns **10 game points**. Wrong picks and pushes earn **0**.

### 2. Definitions

| Term | Meaning |
|------|--------|
| **NFL week** | One official NFL week (Thursday through Monday). |
| **Pick** | One player + **Over** or **Under** their yardage line. |
| **Yardage line** | The benchmark number you're predicting against (whole yards only). |
| **Actual yards** | That player's yards in the real NFL game (see Section 4). |
| **Game points** | Points you earn in this app (not NFL/fantasy points). |
| **Lock** | After lock, a pick cannot be changed or removed. |
| **Push** | Actual yards **exactly equal** the yardage line. |
| **Void** | Pick is removed and scores nothing. |

### 3. Who can play

- Free to play only — no entry fee, no prizes unless added later with separate legal rules.
- One account per person.

### 4. Which yards count

Yardage is based on **position**:

| Position | Yards that count |
|----------|------------------|
| **QB** | Passing yards only |
| **RB** | Rushing yards + receiving yards |
| **WR / TE** | Receiving yards only |

**Not eligible:** kickers, defenses (D/ST), or any position outside QB / RB / WR / TE.

### 5. Yardage line (the number you beat)

#### How we set the line

For each player, before you pick:

1. **If they played last week** → use their yardage from that game (same rules as Section 4).
2. **If they did not play last week** (bye, injury, inactive, etc.) → use their **season average** yardage (same definition).

#### Rounding

- The line is always a **whole number** (no decimals).
- Round to the **nearest whole number** (e.g. 82.4 → **82**, 82.6 → **83**, 82.5 → **83**).

#### What we show you

- Player, team, opponent, game time, **yardage line**, and context from **last game** when that was used for the line.
- We **do not** show season average in the UI (it's only used behind the scenes when they didn't play last week).

#### When the line is fixed

- The line is set when you **submit** the pick and does not change after that.

### 6. Making picks

#### Limits

- **3 picks per NFL week.**
- Must be **3 different players** (not the same player twice).
- **No limit per team** unless added later (e.g. three Chiefs players in one week is allowed).

#### Submitting and editing

- Submit all picks through the app.
- You may **edit or swap** picks until the **week lock** (Section 7).
- **No changes after lock.**

#### Week lock — Thursday Night Football

- **All 3 picks must be submitted before the first game of the NFL week** (Thursday Night Football kickoff).
- When that game starts, the **entire week is locked** for you: no new picks, no edits.
- Plan ahead for Sunday and Monday players — you're predicting before any of those games are played.

### 7. Scoring each pick

After the player's game is final:

| Outcome | Game points |
|---------|-------------|
| **Over** and actual yards **>** line | **10** |
| **Under** and actual yards **<** line | **10** |
| **Push** (actual yards **=** line exactly) | **0** |
| **Wrong** (over when under, or under when over) | **0** |

#### Special cases

| Situation | Rule |
|-----------|------|
| Player **inactive** after lock (DNP, healthy scratch, etc.) | Pick is **void** → **0** game points, doesn't count as win or loss |
| Player plays but records **0** yards | Actual = **0**; over/under is scored normally |
| Game **postponed** | Pick carries to the rescheduled game; line and pick stay as submitted |
| **Overtime** | All yards count |
| **NFL stat corrections** | Rescore within 48 hours if the data provider updates official stats |

### 8. Weekly results and leaderboard

- Each NFL week **resets** the pick slate (new 3 picks each week).
- **Weekly score** = sum of game points from your up to 3 picks (voids count as 0).
- **Season leaderboard** = total game points across all weeks.
- **Ties** on the leaderboard can share the same rank.

### 9. Fair play

- Server time and official lock times control eligibility — not screenshots or claims after lock.
- Obvious data errors (wrong player, wrong line) may be corrected or voided.
- Multiple accounts to farm points are not allowed.

### 10. Example

**Week 5 — you submit before TNF:**

| Player | Position | Line | Your pick | Actual | Result |
|--------|----------|------|-----------|--------|--------|
| Player A (RB) | RB | 87 | **Over** | 94 rush+rec | ✅ 10 pts |
| Player B (WR) | WR | 62 | **Under** | 58 rec | ✅ 10 pts |
| Player C (QB) | QB | 241 | **Over** | 241 pass | Push → 0 pts |

**Weekly total: 20 game points**

### 11. Cheat sheet

- **3 picks** / week, **3 different players**
- **Over/under** on **whole-number** yardage lines
- **QB** = pass | **RB** = rush + rec | **WR/TE** = rec
- Line from **last game**, or **season average** if no last game
- **All picks due before TNF** — then locked for the week
- **Correct = 10** | **Wrong or push = 0** | **Inactive = void**
- **Free to play**, weekly reset, no kickers/defense

---

## Project structure

```
Football/
├── apps/
│   ├── api/          # Node.js + Express API
│   └── web/          # React + Vite frontend
├── packages/
│   ├── db/           # Prisma schema + PostgreSQL client
│   └── shared/       # Shared types and Zod schemas
├── docker-compose.yml
└── package.json      # npm workspaces root
```

## Getting started

### Prerequisites

- Node.js 20+
- Docker (for local PostgreSQL)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment variables
cp .env.example .env

# 3. Start PostgreSQL
docker compose up -d

# 4. Run database migrations
npm run db:migrate

# 5. Start API + web app
npm run dev
```

- **Web:** http://localhost:5173
- **API:** http://localhost:3001
- **Health check:** http://localhost:3001/health

### Useful commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start API and web together |
| `npm run dev:api` | API only |
| `npm run dev:web` | Web only |
| `npm run db:migrate` | Apply Prisma migrations |
| `npm run db:studio` | Open Prisma Studio |
| `npm run build` | Build all packages |

## Project status

**Current phase:** Repo scaffolded. API health check and web shell in place. NFL data sync and pick flow not started.
