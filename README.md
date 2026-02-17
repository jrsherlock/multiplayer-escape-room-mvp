# Cybercade — Multiplayer Escape Room Platform

A browser-based multiplayer escape room that replaces boring annual security awareness training with a genuinely fun 30-minute team challenge. Teams of 2–6 coworkers collaborate to solve cybersecurity-themed puzzles, learning real security concepts through gameplay — not lectures.

## Why This Exists

Traditional security training fails because employees click through slides, guess on quizzes, and forget everything within a week. Escape rooms fix this by requiring active participation, team communication, and problem-solving under pressure — creating emotional memories that stick.

Cybercade is built for **non-technical employees** (accountants, project managers, HR, sales reps). Zero install, 30-second onboarding, point-and-click simplicity.

## Current State: Vertical Slice

A playable 2-puzzle escape room with real-time multiplayer, lobby system, chat, 30-minute countdown timer, hint system, scoring, and post-game debrief.

### Puzzle 1: The Suspicious Inbox (Asymmetric Information)

Player A sees an email inbox with 8 messages. Player B sees a security scanner with URL analysis and attachment reports. Neither can see the other's data — they must communicate via chat to flag exactly the phishing emails.

**Teaches:** How to spot phishing by examining sender addresses, URL destinations, urgency language, and suspicious attachments.

### Puzzle 2: The Password Wall (Simultaneous Action)

A virtual office covered with sticky notes, whiteboards, and desk items. Players search for 4 hidden password fragments among 8 decoys. Once found, two players must enter the password and submit within 3 seconds of each other to open the vault.

**Teaches:** Why passwords on sticky notes are dangerous, password reuse risks, and what makes a strong password.

## Tech Stack

| Layer | Technology |
|---|---|
| Game Engine | Phaser 3 (HTML5 Canvas/WebGL) |
| UI Shell | React 18 |
| Multiplayer Server | Colyseus 0.16+ |
| Server Runtime | Node.js 20 LTS, TypeScript |
| Transport | WebSocket (WSS) |
| Authentication | Supabase Auth (JWT, SSO, anonymous) |
| Database | PostgreSQL (Supabase) |
| Ephemeral State | Redis 7 |
| Learning Analytics | xAPI 1.0.3 (stub) |
| Build System | Turborepo + Vite |

## Architecture

```
┌─────────────────────────────────────────────────┐
│  Browser (React + Phaser 3)                     │
│  ┌──────────┐ ┌──────────┐ ┌─────────────────┐ │
│  │  Lobby   │ │ GameShell│ │  Puzzle Scenes  │ │
│  │  Auth    │ │ Chat/HUD │ │  Inbox/Scanner  │ │
│  └──────────┘ └──────────┘ │  Password Wall  │ │
│                             └─────────────────┘ │
└────────────────────┬────────────────────────────┘
                     │ WebSocket (Colyseus.js SDK)
┌────────────────────┴────────────────────────────┐
│  Colyseus Server (Node.js)                      │
│  ┌──────────────────────────────────────┐       │
│  │ EscapeRoom Handler                   │       │
│  │  - Schema State (authoritative)      │       │
│  │  - Puzzle Logic (Inbox, Password)    │       │
│  │  - Timer, Chat, Hints, Scoring       │       │
│  │  - Auth (Supabase JWT)               │       │
│  └──────────────────────────────────────┘       │
│  xAPI Analytics ──► LRS                         │
└─────────────────────────────────────────────────┘
```

**Server-authoritative:** The Colyseus server is the single source of truth. The client sends inputs ("I clicked the filing cabinet") and renders state. Players never determine puzzle outcomes locally.

## Monorepo Structure

```
cybercade/
├── packages/
│   ├── shared/          # Types, constants, message contracts
│   ├── server/          # Colyseus game server
│   │   └── src/
│   │       ├── rooms/   # EscapeRoom handler + Schema definitions
│   │       ├── auth/    # Supabase JWT validation
│   │       ├── systems/ # Scoring engine
│   │       ├── analytics/ # xAPI statement emitter (stub)
│   │       └── utils/   # Room code generator
│   └── client/          # React + Phaser client
│       └── src/
│           ├── components/ # Lobby, GameShell, Chat, Timer, Puzzles, Debrief
│           ├── contexts/   # GameContext (Colyseus room provider)
│           └── game/       # Phaser config, Colyseus client manager
├── docker-compose.yml   # Redis + PostgreSQL for local dev
├── turbo.json           # Turborepo build pipelines
└── package.json         # npm workspaces root
```

## Getting Started

### Prerequisites

- Node.js 20+
- Docker (for Redis and PostgreSQL)

### Setup

```bash
# Clone the repo
git clone https://github.com/jrsherlock/multiplayer-escape-room-mvp.git
cd multiplayer-escape-room-mvp

# Install dependencies
npm install

# Start Redis + PostgreSQL
docker compose up -d

# Copy environment variables
cp .env.example .env
```

### Development

```bash
# Start the Colyseus server (terminal 1)
cd packages/server && npm run dev

# Start the Vite dev server (terminal 2)
cd packages/client && npm run dev
```

Open http://localhost:5173 in two browser windows. Create a room in one, join with the code in the other, and start playing.

### Build

```bash
# Build all packages
npm run build
```

## How It Works

1. **Lobby:** A host creates a room and gets a 6-character code. Teammates enter the code to join.
2. **Briefing:** A short narrative sets the scene — "A data breach has been detected..."
3. **Puzzle 1:** Players are split into inbox and scanner views. They communicate via chat to identify phishing emails.
4. **Puzzle 2:** Players search the virtual office for password fragments, then coordinate a simultaneous vault submission.
5. **Escape:** If both puzzles are solved before the 30-minute timer expires, the team escapes.
6. **Debrief:** An interactive post-game screen reveals what security concept each puzzle taught, with actionable takeaways.

## Gamification

- **30-minute countdown** with atmospheric urgency cues at 10min, 5min, and 1min
- **Scoring:** Base points + speed bonus + accuracy bonus − hint penalties
- **3-tier hint system:** Auto-nudge at 90s idle, directional hints on request, near-solution hints for stuck teams
- **Post-game debrief** with per-puzzle breakdowns and real-world security lessons

## Roadmap

The vertical slice proves the tech stack. The full platform includes:

- [ ] Puzzle 3: Office Search (resource dependency + shared inventory)
- [ ] Puzzle 4: Incident Timeline (progressive revelation)
- [ ] Puzzle 5: Response Room (role-based specialization)
- [ ] Phaser visual scenes (animated 2D escape room)
- [ ] Organization leaderboards and badges
- [ ] xAPI integration with Learning Record Store
- [ ] SCORM/LMS compatibility
- [ ] Seasonal scenario editor
- [ ] Production deployment (AWS ECS + CloudFront)

## License

Proprietary — ProCircular, Inc.
