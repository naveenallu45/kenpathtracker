const { pool } = require('../config/db');

const TIME_SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      DO $$ BEGIN
        CREATE TYPE user_role AS ENUM ('patient', 'doctor');
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role user_role NOT NULL DEFAULT 'patient',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Existing DBs created before role existed
    await client.query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS role user_role NOT NULL DEFAULT 'patient';
    `);

    await client.query(`
      DO $$ BEGIN
        CREATE TYPE time_slot AS ENUM (
          'morning',
          'after_breakfast',
          'after_lunch',
          'after_dinner'
        );
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS readings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        reading_date DATE NOT NULL,
        time_slot time_slot NOT NULL,
        value INTEGER NOT NULL CHECK (value >= 40 AND value <= 600),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (user_id, reading_date, time_slot)
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_readings_user_date
      ON readings (user_id, reading_date);
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS doctor_patients (
        id SERIAL PRIMARY KEY,
        doctor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        patient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (doctor_id, patient_id),
        CHECK (doctor_id <> patient_id)
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_doctor_patients_doctor
      ON doctor_patients (doctor_id);
    `);

    await client.query(`
      ALTER TABLE readings
      ADD COLUMN IF NOT EXISTS note VARCHAR(280);
    `);

    await client.query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS target_low INTEGER NOT NULL DEFAULT 70;
    `);
    await client.query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS target_high INTEGER NOT NULL DEFAULT 140;
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(160) NOT NULL,
        body TEXT NOT NULL,
        type VARCHAR(40) NOT NULL DEFAULT 'reminder',
        read_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_notifications_user
      ON notifications (user_id, created_at DESC);
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS care_plans (
        id SERIAL PRIMARY KEY,
        doctor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        patient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        medicines TEXT NOT NULL DEFAULT '',
        diet TEXT NOT NULL DEFAULT '',
        lifestyle TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_care_plans_patient
      ON care_plans (patient_id, updated_at DESC);
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS coach_messages (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
        content TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_coach_messages_user
      ON coach_messages (user_id, created_at ASC);
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS medication_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        taken_on DATE NOT NULL,
        taken BOOLEAN NOT NULL DEFAULT TRUE,
        note VARCHAR(200),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (user_id, taken_on)
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_medication_logs_user
      ON medication_logs (user_id, taken_on DESC);
    `);

    await client.query('COMMIT');
    console.log('Migration completed successfully.');
    console.log('Time slots:', TIME_SLOTS.join(', '));
    console.log('Roles: patient, doctor');
    console.log('Extras: notes, goals, notifications, care plans, coach, meds');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
