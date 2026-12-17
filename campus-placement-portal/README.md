# Smart Campus Placement Portal

A full-stack campus recruitment platform for students, recruiters, and placement officers (admins).

**Tech Stack:** React.js · Node.js · Express.js · PostgreSQL · JWT Authentication · REST APIs

## Features
- JWT authentication with role-based access control (student / recruiter / admin)
- Job posting management with search & filters (type, location, work mode, package, branch)
- Eligibility-checked job applications with cover notes
- Application status pipeline: applied → shortlisted → interview → offered / rejected
- Interview scheduling with rounds, feedback, and results
- Auto-generated placement records when an offer is made
- Role-aware dashboards with placement analytics (charts via Recharts)
- Admin user management (activate/deactivate accounts)

## Project Structure
```
campus-placement-portal/
├── backend/     # Node.js + Express REST API + PostgreSQL
└── frontend/    # React.js single-page application
```

See `backend/README.md` and `frontend/README.md` (this file covers everything you need) — full run instructions are below.
