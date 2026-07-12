const pool = require('./db');

export default async function handler(req, res) {
  // Extract ID from query if present (for PUT/DELETE)
  const id = req.query.id || req.body?.id || null;

  try {
    if (req.method === 'GET') {
      const [rows] = await pool.query('SELECT * FROM posts ORDER BY created_at DESC');
      const posts = rows.map(r => ({
        ...r,
        featured: !!r.featured
      }));
      return res.status(200).json(posts);
    } 
    
    else if (req.method === 'POST') {
      const { id, title, slug, excerpt, content, category, author, date, featured } = req.body;
      await pool.query(
        `INSERT INTO posts (id, title, slug, excerpt, content, category, author, date, featured) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, title, slug, excerpt, content, category, author, date, featured ? 1 : 0]
      );
      return res.status(201).json({ message: 'Post created' });
    } 
    
    else if (req.method === 'PUT') {
      if (!id) return res.status(400).json({ error: 'Post ID is required' });
      const { title, slug, excerpt, content, category, author, date, featured } = req.body;
      await pool.query(
        `UPDATE posts 
         SET title=?, slug=?, excerpt=?, content=?, category=?, author=?, date=?, featured=? 
         WHERE id=?`,
        [title, slug, excerpt, content, category, author, date, featured ? 1 : 0, id]
      );
      return res.status(200).json({ message: 'Post updated' });
    } 
    
    else if (req.method === 'DELETE') {
      if (!id) return res.status(400).json({ error: 'Post ID is required' });
      await pool.query('DELETE FROM posts WHERE id=?', [id]);
      return res.status(200).json({ message: 'Post deleted' });
    } 
    
    else {
      res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
      return res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Failed to process post request' });
  }
}
