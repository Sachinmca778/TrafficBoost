require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');

async function seed() {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

    console.log('Connecting to database to insert data...');
    const sql = fs.readFileSync('insert_data.sql', 'utf8');
    await pool.query(sql);
    
    console.log('Dummy data inserted successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Error inserting data:', err);
    process.exit(1);
  }
}

seed();
