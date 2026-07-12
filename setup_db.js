require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');

async function setup() {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

    console.log('Connecting to database...');
    const schema = fs.readFileSync('schema.sql', 'utf8');
    const statements = schema.split(';').filter(stmt => stmt.trim() !== '');

    for (let stmt of statements) {
      if (stmt.trim()) {
        console.log('Executing:', stmt.substring(0, 50) + '...');
        await pool.query(stmt);
      }
    }
    
    console.log('Database tables created successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

setup();
