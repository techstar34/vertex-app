const express = require('express');
const db = require('../database');
const { authenticateToken } = require('./auth');
const router = express.Router();

router.post('/', (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  db.run(
    'INSERT INTO chats (name, email, message) VALUES (?, ?, ?)',
    [name, email, message],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'Chat message sent successfully.', chatId: this.lastID });
    }
  );
});

router.get('/', authenticateToken, (req, res) => {
  db.all('SELECT * FROM chats ORDER BY created_at DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ chats: rows });
  });
});

module.exports = router;

