const express = require('express');
const db = require('../database');
const { authenticateToken } = require('./auth');
const router = express.Router();

router.post('/', (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  db.run(
    'INSERT INTO contacts (name, email, subject, message) VALUES (?, ?, ?, ?)',
    [name, email, subject, message],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'Message sent successfully.', contactId: this.lastID });
    }
  );
});

router.post('/ticket', authenticateToken, (req, res) => {
  const { category, subject, message } = req.body;
  const user_id = req.user.id;
  const name = req.user.fullName || req.user.email;
  const email = req.user.email;

  if (!category || !subject || !message) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  db.run(
    'INSERT INTO tickets (user_id, name, email, category, subject, message) VALUES (?, ?, ?, ?, ?, ?)',
    [user_id, name, email, category, subject, message],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'Support ticket created successfully.', ticketId: this.lastID });
    }
  );
});

router.get('/tickets', authenticateToken, (req, res) => {
  db.all(
    'SELECT * FROM tickets WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ tickets: rows });
    }
  );
});

module.exports = router;

