const bcrypt = require('bcrypt');
const { pool } = require('../config/db');

async function upsertUser(client, { name, email, password, role }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const result = await client.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE
       SET name = EXCLUDED.name,
           password_hash = EXCLUDED.password_hash,
           role = EXCLUDED.role
     RETURNING id, email, role`,
    [name, email, passwordHash, role]
  );
  return result.rows[0];
}

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const patient = await upsertUser(client, {
      name: 'Demo Patient',
      email: 'demo@sweety.app',
      password: 'Demo1234',
      role: 'patient',
    });

    const sparsePatient = await upsertUser(client, {
      name: 'Sparse Patient',
      email: 'sparse@sweety.app',
      password: 'Demo1234',
      role: 'patient',
    });

    const doctor = await upsertUser(client, {
      name: 'Demo Doctor',
      email: 'doctor@sweety.app',
      password: 'Demo1234',
      role: 'doctor',
    });

    await client.query('DELETE FROM readings WHERE user_id = ANY($1::int[])', [
      [patient.id, sparsePatient.id],
    ]);
    await client.query('DELETE FROM doctor_patients WHERE doctor_id = $1', [doctor.id]);

    await client.query(
      `INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2), ($1, $3)`,
      [doctor.id, patient.id, sparsePatient.id]
    );

    // Sample readings for demo patient (Sep–Oct 2026)
    const samples = [
      ['2026-09-28', 'morning', 112],
      ['2026-09-28', 'after_breakfast', 148],
      ['2026-09-28', 'after_lunch', 132],
      ['2026-09-28', 'after_dinner', 141],
      ['2026-09-29', 'morning', 108],
      ['2026-09-29', 'after_breakfast', 155],
      ['2026-09-29', 'after_lunch', 126],
      ['2026-09-30', 'morning', 118],
      ['2026-09-30', 'after_lunch', 139],
      ['2026-09-30', 'after_dinner', 150],
      ['2026-10-01', 'morning', 105],
      ['2026-10-01', 'after_breakfast', 142],
      ['2026-10-01', 'after_lunch', 128],
      ['2026-10-01', 'after_dinner', 135],
      ['2026-10-05', 'morning', 110],
      ['2026-10-05', 'after_breakfast', 160],
      ['2026-10-10', 'morning', 98],
      ['2026-10-10', 'after_lunch', 145],
      ['2026-10-10', 'after_dinner', 138],
      ['2026-10-15', 'morning', 102],
      ['2026-10-15', 'after_breakfast', 151],
      ['2026-10-15', 'after_lunch', 130],
      ['2026-10-15', 'after_dinner', 144],
    ];

    for (const [date, slot, value] of samples) {
      await client.query(
        `INSERT INTO readings (user_id, reading_date, time_slot, value)
         VALUES ($1, $2, $3, $4)`,
        [patient.id, date, slot, value]
      );
    }

    // Sparse patient: only 1 reading today-ish sample date so reminders fire
    await client.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value)
       VALUES ($1, $2, $3, $4)`,
      [sparsePatient.id, '2026-10-15', 'morning', 130]
    );

    await client.query('COMMIT');
    console.log('Seed completed.');
    console.log('Patient: demo@sweety.app / Demo1234');
    console.log('Sparse patient (for reminders): sparse@sweety.app / Demo1234');
    console.log('Doctor:  doctor@sweety.app / Demo1234');
    console.log(`Inserted ${samples.length} readings for demo patient.`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
