const { Pool } = require('pg');

const pool = new Pool({
  user: 'phishsim',
  host: 'db',
  database: 'phishsim_db',
  password: 'changeme',
  port: 5432,
});

module.exports = {
  query: (text, params) => pool.query(text, params)
};