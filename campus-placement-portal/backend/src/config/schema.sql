-- ==========================================================
-- Smart Campus Placement Portal - PostgreSQL Schema
-- ==========================================================

DROP TABLE IF EXISTS placements CASCADE;
DROP TABLE IF EXISTS interviews CASCADE;
DROP TABLE IF EXISTS applications CASCADE;
DROP TABLE IF EXISTS jobs CASCADE;
DROP TABLE IF EXISTS student_profiles CASCADE;
DROP TABLE IF EXISTS recruiter_profiles CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ----------------------------------------------------------
-- USERS  (shared login table for student / recruiter / admin)
-- ----------------------------------------------------------
CREATE TABLE users (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(150)  NOT NULL,
    email           VARCHAR(150)  NOT NULL UNIQUE,
    password        VARCHAR(255)  NOT NULL,
    role            VARCHAR(20)   NOT NULL CHECK (role IN ('student','recruiter','admin')),
    phone           VARCHAR(20),
    is_active       BOOLEAN       DEFAULT TRUE,
    created_at      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------
-- STUDENT PROFILES
-- ----------------------------------------------------------
CREATE TABLE student_profiles (
    id                SERIAL PRIMARY KEY,
    user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    roll_number       VARCHAR(50) UNIQUE,
    branch            VARCHAR(100),
    degree            VARCHAR(100),
    graduation_year   INTEGER,
    cgpa              NUMERIC(4,2),
    skills            TEXT[],
    resume_url        VARCHAR(255),
    linkedin_url      VARCHAR(255),
    github_url        VARCHAR(255),
    backlog_count     INTEGER DEFAULT 0,
    placed            BOOLEAN DEFAULT FALSE,
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------
-- RECRUITER PROFILES
-- ----------------------------------------------------------
CREATE TABLE recruiter_profiles (
    id              SERIAL PRIMARY KEY,
    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    company_name    VARCHAR(150) NOT NULL,
    company_website VARCHAR(255),
    industry        VARCHAR(100),
    designation     VARCHAR(100),
    is_verified     BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------
-- JOBS
-- ----------------------------------------------------------
CREATE TABLE jobs (
    id                  SERIAL PRIMARY KEY,
    recruiter_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title               VARCHAR(200) NOT NULL,
    description         TEXT NOT NULL,
    job_type            VARCHAR(30)  NOT NULL CHECK (job_type IN ('full-time','internship','ppo','contract')),
    location            VARCHAR(150),
    work_mode           VARCHAR(20)  DEFAULT 'onsite' CHECK (work_mode IN ('onsite','remote','hybrid')),
    package_min         NUMERIC(10,2),
    package_max         NUMERIC(10,2),
    min_cgpa            NUMERIC(4,2) DEFAULT 0,
    eligible_branches   TEXT[],
    skills_required     TEXT[],
    max_backlogs        INTEGER DEFAULT 0,
    openings            INTEGER DEFAULT 1,
    application_deadline DATE,
    status              VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open','closed','draft')),
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------
-- APPLICATIONS
-- ----------------------------------------------------------
CREATE TABLE applications (
    id              SERIAL PRIMARY KEY,
    job_id          INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    student_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status          VARCHAR(30) DEFAULT 'applied'
                     CHECK (status IN ('applied','shortlisted','interview','offered','rejected','withdrawn')),
    cover_note      TEXT,
    resume_url      VARCHAR(255),
    applied_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (job_id, student_id)
);

-- ----------------------------------------------------------
-- INTERVIEWS
-- ----------------------------------------------------------
CREATE TABLE interviews (
    id               SERIAL PRIMARY KEY,
    application_id   INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    round_number     INTEGER NOT NULL DEFAULT 1,
    round_type       VARCHAR(50) DEFAULT 'technical'
                        CHECK (round_type IN ('technical','hr','managerial','group-discussion','aptitude')),
    scheduled_at     TIMESTAMP NOT NULL,
    duration_minutes INTEGER DEFAULT 30,
    mode             VARCHAR(20) DEFAULT 'online' CHECK (mode IN ('online','offline')),
    location_or_link VARCHAR(255),
    interviewer_name VARCHAR(150),
    status           VARCHAR(20) DEFAULT 'scheduled'
                        CHECK (status IN ('scheduled','completed','cancelled','rescheduled')),
    feedback         TEXT,
    result           VARCHAR(20) CHECK (result IN ('pass','fail','pending')) DEFAULT 'pending',
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------
-- PLACEMENTS (final placement record once offer accepted)
-- ----------------------------------------------------------
CREATE TABLE placements (
    id              SERIAL PRIMARY KEY,
    student_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id          INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    application_id  INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    package_offered NUMERIC(10,2) NOT NULL,
    offer_date      DATE DEFAULT CURRENT_DATE,
    joining_date    DATE,
    status          VARCHAR(20) DEFAULT 'offered' CHECK (status IN ('offered','accepted','declined')),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------
-- INDEXES for performance
-- ----------------------------------------------------------
CREATE INDEX idx_jobs_recruiter ON jobs(recruiter_id);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_applications_job ON applications(job_id);
CREATE INDEX idx_applications_student ON applications(student_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_interviews_application ON interviews(application_id);
CREATE INDEX idx_placements_student ON placements(student_id);

-- ----------------------------------------------------------
-- Seed an admin user (password: Admin@123 -> hashed at init time via script)
-- Seeding is handled by initDb.js so bcrypt hashing is consistent.
-- ----------------------------------------------------------
