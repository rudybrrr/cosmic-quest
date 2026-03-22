# Cosmic Quest - Wellness Challenge Web Application

**Base URL:** `http://localhost:3000`  
**API Base URL:** `http://localhost:3000/api`

---

## 1) Project Overview

**Cosmic Quest** is a gamified, space-themed wellness web application where users complete real-life challenges to progress through a cosmic journey.

This project was built for coursework and is shared publicly as part of my development portfolio. It helped me learn how backend systems work in practice, especially around API design, authentication, database-backed features, and frontend-backend integration.

### Core Game Loop
**Complete Challenges -> Earn Points + Resources -> Unlock Planets -> Build/Upgrade Colonies -> Earn Badges -> Compete on Leaderboard**

---

## 2) Backend Focus and Learning Outcomes

This project helped me practice:

- designing REST-style routes and request flows with Express
- working with MySQL tables, seed data, and relational game data
- implementing JWT-based authentication and protected endpoints
- building CRUD features that connect frontend interactions to persistent backend state
- structuring a small full-stack project with controllers, models, middleware, and services

---

## 3) Tech Stack

- **Frontend:** HTML5, CSS3, Bootstrap 5, Vanilla JavaScript (Fetch API)
- **Backend:** Node.js, Express.js
- **Database:** MySQL (mysql2 connection pool)
- **Security:** JWT (sessions), bcrypt (password hashing)
- **Quality/DevTools:** Morgan request logging, Express rate limiter, Nodemon

---

## 4) Installation & Setup (Run Locally)

### Prerequisites
- Node.js (v14+)
- MySQL Server (8.0+ recommended)
- (Optional) Postman (for screenshots + manual API testing)

### Step A - Install dependencies
```bash
npm install
```

### Step B - Create `.env`
Create a `.env` file at the project root:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_DATABASE=cosmic_quest

# JWT
JWT_SECRET_KEY=your_secret_here
JWT_EXPIRES_IN=2h
JWT_ALGORITHM=HS256
```

> Do NOT commit `.env`. Use `.env.example` if you want to share config structure.

### Step C - Initialise DB + seed data
This creates the schema and tables, then inserts seed data such as users, planets, challenges, and badges.

```bash
npm run init_tables
```

(Optional) Reset tables (drop + recreate + reseed tables):
```bash
npm run reset_table
```

### Step D - Start the app
Development:
```bash
npm run dev
```

Open:
- Frontend: `http://localhost:3000`
- API: `http://localhost:3000/api`

---

## 5) Game Design & Mechanics (How Cosmic Quest Works)

### 5.1 Users, Points, and Resources
- **Points**: earned by completing challenges; used mainly to **unlock planets**.
- **Stardust**: earned when completing challenges; used for **colony building/upgrading**.
- **Ore**: earned on higher-value completions (for example, conditional reward rules for higher-point challenges); used for **colony building/upgrading**.

> Tip: You can observe the economy values changing live in the **navbar resource display** after login.

### 5.2 Planets (Progression Gate)
- Each planet has an **unlock cost** (points).
- Unlocking expands your reachable world and enables colony building on that planet.

### 5.3 Colonies (Long-Term Progress)
- Once a planet is unlocked, a user can **build a colony** on it by spending resources.
- Colonies can then be **upgraded** and optionally **renamed** for additional resource costs.
- Colony level provides an extra milestone-based progression path beyond just points.

### 5.4 Badges (Milestone Achievements)
Badges are awarded automatically when users hit progression milestones, such as:
- first completion
- first planet unlock
- first colony build
- colony level milestones
- creating challenges (creator badge)

### 5.5 Leaderboard + Stats
- The leaderboard ranks players by progress (points-focused).
- A stats endpoint aggregates user progress such as completions, planets unlocked, colonies, and badges.

---

## 6) Frontend (How to Use the App)

### 6.1 Guest vs Logged-in Experience
**Before login (Guest):**
- You can browse public content like challenges, planets, players, and the leaderboard.
- Game actions such as completing challenges, unlocking planets, colony changes, and editing challenges require login.

**After login (User):**
- Navbar shows your live points, stardust, and ore.
- You can perform progression actions and see your badges and progress update immediately.

### 6.2 Suggested User Flow
1. **Register** or **Login**
   - Pages: `register.html`, `login.html`
2. **Dashboard**
   - Page: `dashboard.html`
   - Shows your progress summary + resources
3. **Challenges**
   - Page: `challenges.html`
   - Search/filter challenges, then **complete** one (creates a completion + rewards)
4. **Completions / Activity Log**
   - Page: `completions.html`
   - Verify your completion exists; edit/delete if needed (owner-only)
5. **Planets**
   - Page: `planets.html`
   - Unlock a planet (spend points)
6. **Planet Details**
   - Page: `planet-details.html?planet_id=<id>`
   - View missions; build/upgrade/rename colony (spend stardust/ore)
7. **Badges**
   - Page: `badges.html`
   - Verify milestone badges
8. **Leaderboard + Players**
   - Pages: `leaderboard.html`, `players.html`, `player.html?user_id=<id>`

---

## 7) Seed Data (For Fast Testing)

After `npm run init_tables`, the database includes sample data so the app can be tested locally right away.

- Sample users are seeded for quick login and feature testing
- Seed password (for demo): `1234`

You can also create your own account via the UI.

---

## 8) Project Structure (High-Level)

```text
.
|- index.js
|- package.json
|- public/                 # frontend pages + css + js
`- src/
   |- app.js               # express app config + /api routing + static hosting
   |- configs/             # schema + table initialisation scripts
   |- controllers/         # request flow (middleware chains)
   |- middlewares/         # reusable auth/security middleware (JWT, bcrypt, etc.)
   |- models/              # SQL-only modules (mysql2 callbacks)
   |- routes/              # endpoint definitions (no business logic)
   `- services/            # db pool, shared utilities
```

---

## 9) Testing the API (Postman + Manual)

### A) Base URL
`http://localhost:3000/api`

### B) Get a JWT Token (Auth)
1. Register:
- `POST /auth/register`

2. Login:
- `POST /auth/login`

Copy the returned token.

### C) Use token for protected endpoints
Add request header:
- `Authorization: Bearer <token>`

### D) Suggested Postman workflow
1. Create a collection called **Cosmic Quest API**
2. Add an **Auth** folder:
   - Register
   - Login
   - Me
3. Save the token from Login into an environment variable (for example, `token`)
4. In protected requests, set header:
   - `Authorization: Bearer {{token}}`

---

## 10) Full Endpoint List

> All routes below are prefixed with `/api`.

### Authentication (JWT)
| Method | Path | Protected | Description |
|:--:|:--|:--:|:--|
| POST | `/auth/register` | No | Register user + return JWT |
| POST | `/auth/login` | No | Login (username/email) + return JWT |
| GET | `/auth/me` | Yes | Get current user profile from token |

### Users & Progress
| Method | Path | Protected | Description |
|:--:|:--|:--:|:--|
| POST | `/users` | No | Legacy create user route |
| GET | `/users` | No | List users |
| GET | `/users/:user_id` | No | Get user by ID |
| PUT | `/users/:user_id` | Yes (owner) | Update user |
| GET | `/users/:user_id/stats` | No | User stats summary |
| GET | `/users/leaderboard` | No | Leaderboard (optional `limit`) |
| DELETE | `/users/:user_id` | Yes (owner) | Self-delete user |
| GET | `/users/:user_id/total-points` | No | Get total points |
| GET | `/users/:user_id/badges` | No | List badges earned by user |

### Challenges
| Method | Path | Protected | Description |
|:--:|:--|:--:|:--|
| POST | `/challenges` | Yes | Create challenge |
| GET | `/challenges` | No | List challenges |
| DELETE | `/challenges/:challenge_id` | Yes (creator) | Delete challenge |
| PUT | `/challenges/:challenge_id` | Yes (creator) | Update challenge |
| GET | `/challenges/:challenge_id/details` | No | Challenge details |

### Completions (Activity)
| Method | Path | Protected | Description |
|:--:|:--|:--:|:--|
| POST | `/challenges/:challenge_id` | Yes | Create completion (earn rewards) |
| GET | `/challenges/:challenge_id` | No | List attempts for a challenge |
| GET | `/completions` | No | Filter completions by `user_id` and/or `challenge_id` |
| GET | `/completions/:completion_id` | No | Get completion by ID |
| PUT | `/completions/:completion_id` | Yes (owner) | Update completion details |
| DELETE | `/completions/:completion_id` | Yes (owner) | Delete completion |

### Planets & Missions
| Method | Path | Protected | Description |
|:--:|:--|:--:|:--|
| GET | `/planets` | No | List all planets |
| GET | `/planets/:planet_id/challenges` | No | List missions on a planet |
| GET | `/planets/:planet_id` | No | Get planet details |
| POST | `/challenges/:challenge_id/planets/:planet_id` | Yes (creator) | Link challenge to planet |

### User -> Planets (Unlocking + Colonies)
| Method | Path | Protected | Description |
|:--:|:--|:--:|:--|
| GET | `/users/:user_id/planets` | No | List unlocked planets by user |
| POST | `/users/:user_id/planets/:planet_id/unlock` | Yes (owner) | Unlock planet (spend points) |
| GET | `/users/:user_id/planets/:planet_id` | No | Get deep planet status (unlocked + colony info) |
| POST | `/users/:user_id/planets/:planet_id/colony` | Yes (owner) | Build colony (spend resources) |
| PUT | `/users/:user_id/planets/:planet_id/colony` | Yes (owner) | Upgrade and/or rename colony |

### Badges
| Method | Path | Protected | Description |
|:--:|:--|:--:|:--|
| GET | `/badges` | No | List all badges |

---

## 11) Common Request Bodies (Quick Reference)

### Register
`POST /api/auth/register`
```json
{ "username": "NewCommander", "email": "new@example.com", "password": "abc12345" }
```

### Login
`POST /api/auth/login`
```json
{ "identifier": "NewCommander", "password": "abc12345" }
```

### Create completion
`POST /api/challenges/:challenge_id`
```json
{ "details": "Completed after a 20-min walk" }
```

### Unlock planet
`POST /api/users/:user_id/planets/:planet_id/unlock`
```json
{}
```

### Build colony
`POST /api/users/:user_id/planets/:planet_id/colony`
```json
{ "colony_name": "Venus Base" }
```

### Upgrade / Rename colony
Rename only:
```json
{ "colony_name": "New Name" }
```

Upgrade only:
```json
{ "upgrade": true }
```

Upgrade + rename:
```json
{ "upgrade": true, "colony_name": "Venus Base II" }
```

---

## 12) Demo Video
YouTube (unlisted): https://youtu.be/m4BX6mw6aQs

---

## 13) Troubleshooting

- **DB connection error:** confirm MySQL is running and `.env` values are correct.
- **Schema/tables missing:** run `npm run init_tables` again.
- **401 Unauthorized:** missing/invalid token -> login again and attach `Authorization: Bearer <token>`.
- **403 Forbidden:** you are not the owner/creator for that action.

---
*End of README.md*
