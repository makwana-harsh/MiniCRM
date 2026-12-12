import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();
const { Pool, types } = pg;

// Keep DATE columns as plain 'YYYY-MM-DD' strings (prevents UTC timezone shifts)
types.setTypeParser(1082, (val) => val);

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const app = express();

app.use(cors());
app.use(express.json());

const VALID_STATUSES = ['New', 'Contacted', 'Won', 'Lost'];

const validateLead = ({ name, email, phone, status }) => {
  if (!name?.trim()) return 'Name is required.';
  if (!email?.trim() && !phone?.trim()) return 'Email or phone is required.';
  if (status && !VALID_STATUSES.includes(status)) return 'Invalid status.';
  return null;
};

// GET all leads (supports optional ?search= and ?status=)
app.get('/api/leads', async (req, res) => {
  try {
    const { search = '', status = '' } = req.query;
    const conditions = [];
    const values = [];

    if (search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(`name ILIKE $${values.length}`);
    }
    if (status && status !== 'All') {
      values.push(status);
      conditions.push(`status = $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT * FROM leads ${where} ORDER BY created_at DESC`,
      values
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create lead
app.post('/api/leads', async (req, res) => {
  const err = validateLead(req.body);
  if (err) return res.status(400).json({ error: err });

  const { name, email = null, phone = null, status = 'New', follow_up_date = null } = req.body;
  try {
    const { rows } = await pool.query(
      `INSERT INTO leads (name, email, phone, status, follow_up_date)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [name.trim(), email?.trim() || null, phone?.trim() || null, status, follow_up_date || null]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT update lead
app.put('/api/leads/:id', async (req, res) => {
  const err = validateLead(req.body);
  if (err) return res.status(400).json({ error: err });

  const { name, email = null, phone = null, status = 'New', follow_up_date = null } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE leads
       SET name = $1, email = $2, phone = $3, status = $4, follow_up_date = $5
       WHERE id = $6 RETURNING *`,
      [name.trim(), email?.trim() || null, phone?.trim() || null, status, follow_up_date || null, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Lead not found.' });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/leads/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('DELETE FROM leads WHERE id = $1 RETURNING *', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Lead not found.' });
    res.json({ deleted: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));