const pool = require('./db');

export default async function handler(req, res) {
  const email = req.query.email || req.body?.email || null;

  try {
    if (req.method === 'GET') {
      const [rows] = await pool.query('SELECT email FROM subscribers ORDER BY subscribed_at DESC');
      return res.status(200).json(rows.map(r => r.email));
    } 
    
    else if (req.method === 'POST') {
      if (!email) return res.status(400).json({ error: 'Email is required' });
      await pool.query('INSERT IGNORE INTO subscribers (email) VALUES (?)', [email]);
      return res.status(201).json({ message: 'Subscribed successfully' });
    } 
    
    else if (req.method === 'DELETE') {
      if (!email) return res.status(400).json({ error: 'Email is required' });
      await pool.query('DELETE FROM subscribers WHERE email=?', [email]);
      return res.status(200).json({ message: 'Subscriber deleted' });
    } 
    
    else {
      res.setHeader('Allow', ['GET', 'POST', 'DELETE']);
      return res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Failed to process subscriber request' });
  }
}
