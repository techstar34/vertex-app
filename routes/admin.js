const express = require('express');
const db = require('../database');
const { authenticateToken } = require('./auth');
const router = express.Router();

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}

router.get('/users', authenticateToken, requireAdmin, (req, res) => {
  db.all('SELECT id, fullName, email, role, created_at FROM users ORDER BY created_at DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ users: rows });
  });
});

router.get('/orders', authenticateToken, requireAdmin, (req, res) => {
  db.all(`
    SELECT o.*, u.fullName, u.email 
    FROM orders o 
    JOIN users u ON o.user_id = u.id 
    ORDER BY o.created_at DESC
  `, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ orders: rows });
  });
});

router.put('/orders/:id/status', authenticateToken, requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!['pending', 'in_progress', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }

  db.run(
    'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [status, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Order not found.' });
      res.json({ message: 'Order status updated successfully.' });
    }
  );
});

router.get('/contacts', authenticateToken, requireAdmin, (req, res) => {
  db.all('SELECT * FROM contacts ORDER BY created_at DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ contacts: rows });
  });
});

router.get('/tickets', authenticateToken, requireAdmin, (req, res) => {
  db.all('SELECT * FROM tickets ORDER BY created_at DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ tickets: rows });
  });
});

router.put('/tickets/:id/status', authenticateToken, requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }

  db.run(
    'UPDATE tickets SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [status, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Ticket not found.' });
      res.json({ message: 'Ticket status updated successfully.' });
    }
  );
});

router.get('/stats', authenticateToken, requireAdmin, (req, res) => {
  db.get('SELECT COUNT(*) as totalUsers FROM users', [], (err, users) => {
    if (err) return res.status(500).json({ error: err.message });
    db.get('SELECT COUNT(*) as totalOrders FROM orders', [], (err, orders) => {
      if (err) return res.status(500).json({ error: err.message });
      db.get('SELECT COUNT(*) as totalContacts FROM contacts', [], (err, contacts) => {
        if (err) return res.status(500).json({ error: err.message });
        db.get('SELECT COUNT(*) as totalTickets FROM tickets', [], (err, tickets) => {
          if (err) return res.status(500).json({ error: err.message });
          db.get('SELECT COUNT(*) as totalChats FROM chats', [], (err, chats) => {
            if (err) return res.status(500).json({ error: err.message });
            db.get('SELECT COUNT(*) as totalPayments FROM payments', [], (err, payments) => {
              if (err) return res.status(500).json({ error: err.message });
              res.json({
                stats: {
                  totalUsers: users.totalUsers,
                  totalOrders: orders.totalOrders,
                  totalContacts: contacts.totalContacts,
                  totalTickets: tickets.totalTickets,
                  totalChats: chats.totalChats,
                  totalPayments: payments.totalPayments
                }
              });
            });
          });
        });
      });
    });
  });
});

router.put('/payments/:id/status', authenticateToken, requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!['pending', 'completed', 'failed', 'refunded'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }

  db.run(
    'UPDATE payments SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [status, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Payment not found.' });
      res.json({ message: 'Payment status updated successfully.' });
    }
  );
});

module.exports = router;
