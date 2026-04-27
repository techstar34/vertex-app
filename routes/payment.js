const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { authenticateToken } = require('./auth');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'vertex_super_secret_key_2024';

const clients = new Map();

function broadcastPaymentUpdate(payment) {
  const message = `data: ${JSON.stringify(payment)}\n\n`;
  clients.forEach((res, userId) => {
    if (payment.user_id === userId || payment.broadcast === true) {
      res.write(message);
    }
  });
}

function authenticateTokenSSE(req, res, next) {
  const token = req.query.token;
  if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
    req.user = user;
    next();
  });
}

router.get('/stream', authenticateTokenSSE, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const userId = req.user.id;
  clients.set(userId, res);

  res.write(`data: ${JSON.stringify({ type: 'connected', message: 'Real-time payment updates active' })}\n\n`);

  req.on('close', () => {
    clients.delete(userId);
  });
});

router.post('/create', authenticateToken, (req, res) => {
  const { order_id, amount, method } = req.body;
  const user_id = req.user.id;

  if (!order_id || !amount || !method) {
    return res.status(400).json({ error: 'Order ID, amount, and payment method are required.' });
  }

  const validMethods = ['card', 'upi', 'wallet', 'netbanking'];
  if (!validMethods.includes(method)) {
    return res.status(400).json({ error: 'Invalid payment method.' });
  }

  db.get('SELECT * FROM orders WHERE id = ? AND user_id = ?', [order_id, user_id], (err, order) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    db.get('SELECT * FROM payments WHERE order_id = ? AND status = ?', [order_id, 'completed'], (err, existing) => {
      if (err) return res.status(500).json({ error: err.message });
      if (existing) return res.status(400).json({ error: 'Payment already completed for this order.' });

      db.run(
        'INSERT INTO payments (user_id, order_id, amount, method, status) VALUES (?, ?, ?, ?, ?)',
        [user_id, order_id, amount, method, 'pending'],
        function (err) {
          if (err) return res.status(500).json({ error: err.message });

          const payment = {
            id: this.lastID,
            user_id,
            order_id,
            amount,
            method,
            status: 'pending',
            created_at: new Date().toISOString()
          };

          broadcastPaymentUpdate({ ...payment, type: 'payment_created' });

          res.json({ message: 'Payment initiated.', payment });
        }
      );
    });
  });
});

router.post('/verify', authenticateToken, (req, res) => {
  const { payment_id } = req.body;
  const user_id = req.user.id;

  if (!payment_id) {
    return res.status(400).json({ error: 'Payment ID is required.' });
  }

  db.get('SELECT * FROM payments WHERE id = ? AND user_id = ?', [payment_id, user_id], (err, payment) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!payment) return res.status(404).json({ error: 'Payment not found.' });
    if (payment.status === 'completed') {
      return res.json({ message: 'Payment already completed.', payment });
    }

    const transactionId = 'TXN' + Date.now() + Math.floor(Math.random() * 10000);

    setTimeout(() => {
      db.run(
        'UPDATE payments SET status = ?, transaction_id = ? WHERE id = ?',
        ['completed', transactionId, payment_id],
        function (err) {
          if (err) return res.status(500).json({ error: err.message });

          const updatedPayment = {
            ...payment,
            status: 'completed',
            transaction_id: transactionId,
            updated_at: new Date().toISOString()
          };

          broadcastPaymentUpdate({ ...updatedPayment, type: 'payment_completed' });

          res.json({ message: 'Payment successful.', payment: updatedPayment });
        }
      );
    }, 2000);
  });
});

router.get('/my-payments', authenticateToken, (req, res) => {
  db.all(
    'SELECT p.*, o.service_type, o.budget FROM payments p JOIN orders o ON p.order_id = o.id WHERE p.user_id = ? ORDER BY p.created_at DESC',
    [req.user.id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ payments: rows });
    }
  );
});

router.get('/order/:orderId', authenticateToken, (req, res) => {
  db.get(
    'SELECT * FROM payments WHERE order_id = ? AND user_id = ?',
    [req.params.orderId, req.user.id],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ payment: row });
    }
  );
});

router.get('/all', authenticateToken, (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}, (req, res) => {
  db.all(
    'SELECT p.*, u.fullName, u.email, o.service_type, o.budget FROM payments p JOIN users u ON p.user_id = u.id JOIN orders o ON p.order_id = o.id ORDER BY p.created_at DESC',
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ payments: rows });
    }
  );
});

module.exports = router;
module.exports.broadcastPaymentUpdate = broadcastPaymentUpdate;

