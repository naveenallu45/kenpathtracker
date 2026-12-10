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

    // Remove legacy demo emails from earlier seeds
    await client.query(
      `DELETE FROM users
       WHERE email = ANY($1::text[])`,
      [['demo@sweety.app', 'sparse@sweety.app', 'doctor@sweety.app']]
    );

    const patient = await upsertUser(client, {
      name: 'Priya Sharma',
      email: 'priya.sharma@kenpath.app',
      password: 'Demo1234',
      role: 'patient',
    });

    const sparsePatient = await upsertUser(client, {
      name: 'Arjun Mehta',
      email: 'arjun.mehta@kenpath.app',
      password: 'Demo1234',
      role: 'patient',
    });

    const doctor = await upsertUser(client, {
      name: 'Dr. Ananya Reddy',
      email: 'ananya.reddy@kenpath.app',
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
      ['2026-09-28', 'morning', 112, null],
      ['2026-09-28', 'after_breakfast', 148, 'Had toast with jam'],
      ['2026-09-28', 'after_lunch', 132, null],
      ['2026-09-28', 'after_dinner', 141, null],
      ['2026-09-29', 'morning', 108, null],
      ['2026-09-29', 'after_breakfast', 155, 'Skipped walk'],
      ['2026-09-29', 'after_lunch', 126, null],
      ['2026-09-30', 'morning', 118, null],
      ['2026-09-30', 'after_lunch', 139, null],
      ['2026-09-30', 'after_dinner', 150, 'Late dinner'],
      ['2026-10-01', 'morning', 105, null],
      ['2026-10-01', 'after_breakfast', 142, null],
      ['2026-10-01', 'after_lunch', 128, null],
      ['2026-10-01', 'after_dinner', 135, null],
      ['2026-10-05', 'morning', 110, null],
      ['2026-10-05', 'after_breakfast', 160, 'Birthday cake'],
      ['2026-10-10', 'morning', 98, null],
      ['2026-10-10', 'after_lunch', 145, null],
      ['2026-10-10', 'after_dinner', 138, null],
      ['2026-10-15', 'morning', 102, 'Felt good today'],
      ['2026-10-15', 'after_breakfast', 151, null],
      ['2026-10-15', 'after_lunch', 130, null],
      ['2026-10-15', 'after_dinner', 144, null],
    ];

    for (const [date, slot, value, note] of samples) {
      await client.query(
        `INSERT INTO readings (user_id, reading_date, time_slot, value, note)
         VALUES ($1, $2, $3, $4, $5)`,
        [patient.id, date, slot, value, note]
      );
    }

    // Sparse patient: only 1 reading today-ish sample date so reminders fire
    await client.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value)
       VALUES ($1, $2, $3, $4)`,
      [sparsePatient.id, '2026-10-15', 'morning', 130]
    );

    await client.query('DELETE FROM notifications WHERE user_id = ANY($1::int[])', [
      [patient.id, sparsePatient.id],
    ]);

    await client.query(
      `INSERT INTO notifications (user_id, title, body, type)
       VALUES
         ($1, 'Welcome to Kenpath', 'Log four readings a day so we can explain your sugar in simple words.', 'system'),
         ($1, 'Tip: add notes', 'Write a short note with a reading (meal, walk, stress) to spot patterns later.', 'tip'),
         ($2, 'Reading reminder', 'You have 1/4 readings on 2026-10-15. 3 more to go today.', 'reminder')`,
      [patient.id, sparsePatient.id]
    );

    await client.query('DELETE FROM care_plans WHERE patient_id = ANY($1::int[])', [
      [patient.id, sparsePatient.id],
    ]);

    await client.query(
      `INSERT INTO care_plans (doctor_id, patient_id, medicines, diet, lifestyle, notes)
       VALUES (
         $1,
         $2,
         $3,
         $4,
         $5,
         $6
       )`,
      [
        doctor.id,
        patient.id,
        'Continue current diabetes tablets as advised.\nCheck sugar 4 times a day and bring the log to the next visit.\nIf sugar goes below 70 or you feel shaky, take a quick sweet drink and call the clinic.',
        'Half plate vegetables, quarter plate protein (dal/eggs/paneer), quarter plate roti or rice.\nAvoid sweet drinks, biscuits, and late-night sweets.\nBreakfast idea: eggs or oats / vegetable upma instead of sweet tea with biscuits.',
        'Walk 10–15 minutes after lunch and dinner.\nSleep on time. Drink water through the day.\nDo not skip meals.',
        'Priya, your after-breakfast readings are often a bit high. Follow the food plan above for 2 weeks and we will review together.',
      ]
    );

    await client.query(
      `INSERT INTO notifications (user_id, title, body, type)
       VALUES ($1, 'New advice from your doctor', 'Dr. Ananya Reddy shared medicines / diet guidance for you. Check Home.', 'care_plan')`,
      [patient.id]
    );

    await client.query('COMMIT');
    console.log('Seed completed.');
    console.log('Patient: Priya Sharma — priya.sharma@kenpath.app / Demo1234');
    console.log('Patient: Arjun Mehta (sparse) — arjun.mehta@kenpath.app / Demo1234');
    console.log('Doctor:  Dr. Ananya Reddy — ananya.reddy@kenpath.app / Demo1234');
    console.log(`Inserted ${samples.length} readings for Priya Sharma.`);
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
