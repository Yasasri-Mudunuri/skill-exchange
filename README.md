# Skill Exchange

A full-stack web app where people **trade skills instead of money**. List what you can teach and what you want to learn, find people whose skills fit yours, connect, schedule sessions and rate your teacher.

Built with the MERN stack (MongoDB, Express, React, Node.js).

![Home page](docs/screenshots/01-home.png)

## Features

- **Accounts and security:** sign up and log in with JWT, passwords hashed with bcrypt, password rules (8 to 72 characters, a letter and a number), case-insensitive emails, rate limiting on login and sign-up, security headers (Helmet), CORS limited to the frontend, input validation on every write
- **Profile and skills:** add skills you can teach and skills you want to learn (with levels), a short bio and your location; a dashboard shows how complete your profile is
- **Smart matches:** finds people whose skills fit yours. "Two-way swap" means you can teach each other; "One-way match" means only one side fits. Results are ranked, and people in your area rank higher
- **Explore:** search by one or many skills (partial matches work), switch between people who can teach and people who want to learn, filter by place; people matching the most searched skills come first
- **Public profiles:** skills, rating and reviews of any member
- **Connections:** send, accept or decline connection requests
- **Sessions:** the learner requests a session; the teacher can accept and share a meeting link or place, suggest another time with a message, or decline with a message; the learner can accept the new time; either side can cancel; the teacher marks a session completed
- **Reviews:** after a completed session the learner rates the teacher (1 to 5 stars and a comment); each member's average rating appears on their profile and in search results

## Screenshots

| | |
|---|---|
| ![Dashboard](docs/screenshots/02-dashboard.png) | ![Explore](docs/screenshots/03-explore.png) |
| Dashboard | Explore: search by skill |
| ![Matches](docs/screenshots/04-matches.png) | ![Public profile](docs/screenshots/05-profile-page.png) |
| Matches | Public profile with reviews |
| ![Connections](docs/screenshots/06-connections.png) | ![My profile](docs/screenshots/08-my-profile.png) |
| Connections | My profile |

Sessions: request, reply with a link or a new time, upcoming and completed sessions with reviews

<img src="docs/screenshots/07-sessions.png" alt="Sessions" width="700">

Works on phones too:

<img src="docs/screenshots/09-mobile.png" alt="Mobile view" width="300">

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React, React Router, Axios, plain CSS |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Auth and security | JWT, bcryptjs, Helmet, express-rate-limit, CORS |

## Project structure

```
Skill-exchange/
├── backend/
│   ├── middleware/   JWT check
│   ├── models/       User, Connection, Session, Review
│   ├── routes/       auth, users, match, search, connections, sessions, reviews
│   ├── seed.js       demo data script
│   └── server.js
├── frontend/
│   └── src/
│       ├── api/          calls to the backend
│       ├── components/   Navbar, ProtectedRoute, ConnectionAction
│       ├── pages/        Home, Login, Register, Dashboard, Explore, Matches,
│       │                 Connections, Sessions, Profile, UserProfile
│       └── theme.css
└── docs/screenshots/
```

## Run it locally

You need [Node.js](https://nodejs.org) and a local [MongoDB](https://www.mongodb.com/try/download/community) running.

**1. Backend**

```bash
cd backend
npm install
```

Create a `.env` file from the example (on Windows PowerShell: `copy .env.example .env`; on Mac or Linux: `cp .env.example .env`). Then set `JWT_SECRET` to a long random value. You can generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Start the server:

```bash
npm run dev
```

It prints `Server running on port 5000` and `MongoDB connected successfully`.

**2. Demo data (optional)**

```bash
npm run seed -- --yes
```

This **deletes everything in the database** and adds six demo members with connections, sessions and reviews. Log in with `ravi.teja@example.com` and password `Demo@1234`. Other demo members: `meghana.reddy`, `karthik.varma`, `sneha.pillai`, `arjun.das`, `divya.sharma` (all `@example.com`, same password).

**3. Frontend**

```bash
cd frontend
npm install
npm start
```

Open http://localhost:3000.

## API overview

All routes except sign-up and login need a `Bearer` token.

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Users | `GET /api/users/me`, `PUT /api/users/me`, `GET /api/users/:id` |
| Matches | `GET /api/match/suggestions` |
| Search | `GET /api/search/people?type=teach\|learn&skills=python,excel&location=` |
| Connections | `POST /api/connections`, `GET /api/connections`, `PUT /api/connections/:id/accept`, `PUT /api/connections/:id/decline` |
| Sessions | `POST /api/sessions`, `GET /api/sessions`, `PUT /api/sessions/:id/accept`, `/suggest`, `/decline`, `/accept-time`, `/cancel`, `/complete` |
| Reviews | `POST /api/reviews` |

## Known limitations and future scope

- Learning plans: a skill takes several sessions, so a future version should group sessions into a plan and let the teacher confirm completion of the whole plan
- In-app chat (for example with Socket.io); for now the teacher shares a meeting link or place
- Email verification and password reset
- Skill names are free text, so matching depends on how people write them; a fixed skill list would improve this
- Notifications and automated tests

## Author

Yasasri Mudunuri ([GitHub](https://github.com/Yasasri-Mudunuri))