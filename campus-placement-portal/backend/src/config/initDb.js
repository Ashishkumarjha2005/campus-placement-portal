/**
 * Initializes the database: runs schema.sql then seeds an admin user
 * and a couple of demo accounts so the app is usable immediately.
 *
 * Usage: npm run db:init
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('./db');

async function run() {
  const client = await pool.connect();
  try {
    console.log('Running schema.sql ...');
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await client.query(schema);
    console.log('Schema created.');

    console.log('Seeding demo users ...');
    const adminPass = await bcrypt.hash('Admin@123', 10);
    const recruiterPass = await bcrypt.hash('Recruiter@123', 10);
    const studentPass = await bcrypt.hash('Student@123', 10);

    const adminRes = await client.query(
      `INSERT INTO users (name, email, password, role) VALUES ($1,$2,$3,'admin') RETURNING id`,
      ['Placement Officer', 'admin@campus.edu', adminPass]
    );

    const recruiterRes = await client.query(
      `INSERT INTO users (name, email, password, role) VALUES ($1,$2,$3,'recruiter') RETURNING id`,
      ['Jordan Recruiter', 'recruiter@techcorp.com', recruiterPass]
    );
    await client.query(
      `INSERT INTO recruiter_profiles (user_id, company_name, industry, designation, is_verified)
       VALUES ($1,$2,$3,$4,true)`,
      [recruiterRes.rows[0].id, 'TechCorp Solutions', 'Information Technology', 'HR Manager']
    );

    const studentRes = await client.query(
      `INSERT INTO users (name, email, password, role) VALUES ($1,$2,$3,'student') RETURNING id`,
      ['Ashish Sharma', 'student@campus.edu', studentPass]
    );
    await client.query(
      `INSERT INTO student_profiles (user_id, roll_number, branch, degree, graduation_year, cgpa, skills)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [studentRes.rows[0].id, 'CS2023001', 'Computer Science', 'B.Tech', 2026, 8.4,
        ['JavaScript', 'React', 'Node.js', 'SQL']]
    );

    console.log('Seed complete.');
    console.log('----------------------------------------');
    console.log('Admin login:     admin@campus.edu / Admin@123');
    console.log('Recruiter login: recruiter@techcorp.com / Recruiter@123');
    console.log('Student login:   student@campus.edu / Student@123');
    console.log('----------------------------------------');
  } catch (err) {
    console.error('DB init failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
