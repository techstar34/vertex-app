const express = require('express');
const db = require('../database');
const { authenticateToken } = require('./auth');
const router = express.Router();

router.post('/', authenticateToken, (req, res) => {
  const { service_type, project_details, budget } = req.body;
  const user_id = req.user.id;

  if (!service_type || !project_details || !budget) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  db.run(
    'INSERT INTO orders (user_id, service_type, project_details, budget) VALUES (?, ?, ?, ?)',
    [user_id, service_type, project_details, budget],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'Order placed successfully.', orderId: this.lastID });
    }
  );
});

router.get('/my-orders', authenticateToken, (req, res) => {
  db.all(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ orders: rows });
    }
  );
});

router.get('/:id', authenticateToken, (req, res) => {
  db.get('SELECT * FROM orders WHERE id = ? AND user_id = ?', [req.params.id, req.user.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Order not found.' });
    res.json({ order: row });
  });
});

module.exports = router;

