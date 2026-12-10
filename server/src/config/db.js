const { Pool, types } = require('pg');
require('dotenv').config();

// Return DATE columns as YYYY-MM-DD strings (avoid JS timezone shifts)
types.setTypeParser(types.builtins.DATE, (value) => value);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error', err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
