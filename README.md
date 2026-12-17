# Smart Campus Placement Portal

A full-stack campus recruitment platform that helps placement teams manage students, recruiters, jobs, applications, interviews, and placement analytics.

## Features

- JWT-based login and role-based access for students, recruiters, and admins
- Student and recruiter profile registration
- Job posting, editing, filtering, and closing
- Eligibility-based job applications
- Application pipeline: applied, shortlisted, interview, offered, rejected, or withdrawn
- Interview scheduling with rounds, feedback, mode, and results
- Placement analytics dashboards using Recharts
- Admin tools for viewing and activating or deactivating users

## Tech Stack

| Area | Technology |
| --- | --- |
| Frontend | React 18, React Router, Axios, Recharts |
| Backend | Node.js, Express |
| Database | PostgreSQL 15 |
| Authentication | JSON Web Tokens (JWT), bcrypt |
| Deployment | Docker, Docker Compose |

## Project Structure

```text
campus-placement-portal/
├── backend/
│   ├── src/
│   │   ├── config/       # Database connection and schema initialization
│   │   ├── controllers/  # Request handlers
│   │   ├── middleware/   # Authentication and error handling
│   │   ├── routes/       # REST API route definitions
│   │   └── server.js     # Express entry point
│   └── Dockerfile
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/          # Shared Axios configuration
│   │   ├── components/   # Reusable UI components
│   │   ├── context/      # Authentication state
│   │   └── pages/        # Application screens
│   └── Dockerfile
├── docker-compose.yml
└── package.json
```

## Prerequisites

- Node.js 18 or newer
- npm
- PostgreSQL 15 or Docker Desktop

## Local Development

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/campus-placement-portal.git
cd campus-placement-portal
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..
```

### 2. Configure the backend

Create `backend/.env` from the example file:

```bash
cp backend/.env.example backend/.env
```

Update the values if your PostgreSQL setup differs:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=campus_placement
DB_USER=postgres
DB_PASSWORD=postgres

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d

CLIENT_URL=http://localhost:3000
```

Optionally, configure `frontend/.env`:

```bash
cp frontend/.env.example frontend/.env
```

```env
REACT_APP_API_URL=http://localhost:5000/api
```

### 3. Create the database

Start PostgreSQL and create a database named `campus_placement`, or start PostgreSQL through Docker:

```bash
docker compose up -d db
```

Then initialize the schema and demo accounts:

```bash
cd backend
npm run db:init
cd ..
```

> `npm run db:init` executes `schema.sql`, drops the existing placement tables, recreates the schema, and seeds demo users. Run it only against an expendable development database.

### 4. Start the application

From the repository root:

```bash
npm run dev
```

This starts:

- Frontend: http://localhost:3000
- Backend: http://localhost:5000
- API health check: http://localhost:5000/api/health

## Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@campus.edu` | `Admin@123` |
| Recruiter | `recruiter@techcorp.com` | `Recruiter@123` |
| Student | `student@campus.edu` | `Student@123` |

Change or remove demo credentials before deploying to a shared or production environment.

## Docker

Start PostgreSQL and pgAdmin:

```bash
docker compose up -d db pgadmin
```

Initialize the database through the backend container:

```bash
docker compose run --rm backend npm run db:init
docker compose up --build
```

Docker services:

| Service | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| Backend | http://localhost:5000 |
| pgAdmin | http://localhost:8080 |
| PostgreSQL | `localhost:5432` |

pgAdmin login:

- Email: `admin@local`
- Password: `admin`

PostgreSQL login:

- Database: `campus_placement`
- User: `postgres`
- Password: `postgres`

## Available Scripts

Run these from the repository root:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run frontend and backend concurrently |
| `npm start` | Start frontend and backend |

Backend scripts:

| Command | Purpose |
| --- | --- |
| `npm --prefix backend start` | Start the backend |
| `npm --prefix backend run dev` | Start the backend with Nodemon |
| `npm --prefix backend run db:init` | Initialize and seed PostgreSQL |

Frontend scripts:

| Command | Purpose |
| --- | --- |
| `npm --prefix frontend start` | Start the React development server |
| `npm --prefix frontend run build` | Create a production build |
| `npm --prefix frontend test` | Run React tests |

## API Overview

| Resource | Base route |
| --- | --- |
| Authentication | `/api/auth` |
| Jobs | `/api/jobs` |
| Applications | `/api/applications` |
| Interviews | `/api/interviews` |
| Users | `/api/users` |
| Analytics | `/api/analytics` |
| Health | `/api/health` |

Protected API routes require this header:

```http
Authorization: Bearer <jwt-token>
```

## Database

The PostgreSQL schema includes users, student profiles, recruiter profiles, jobs, applications, interviews, and placements.

Schema initialization is handled by:

- `backend/src/config/schema.sql`
- `backend/src/config/initDb.js`

## Security Notes

- Set a strong, unique `JWT_SECRET` in production.
- Replace all demo credentials.
- Use environment-specific PostgreSQL credentials.
- Do not commit `.env` or real API/database credentials.
- Restrict CORS origins using `CLIENT_URL`.
