const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'vertex.json');

let data = {
  users: [],
  orders: [],
  contacts: [],
  tickets: [],
  chats: [],
  payments: [],
  nextId: { users: 1, orders: 1, contacts: 1, tickets: 1, chats: 1, payments: 1 }
};

function loadData() {
  if (fs.existsSync(DB_PATH)) {
    try {
      const loaded = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
      data = { ...data, ...loaded };
      // Ensure all arrays exist
      if (!data.payments) data.payments = [];
      if (!data.chats) data.chats = [];
      if (!data.nextId) data.nextId = {};
      if (!data.nextId.payments) data.nextId.payments = 1;
      if (!data.nextId.chats) data.nextId.chats = 1;
    } catch (e) {
      console.error('Error loading database:', e.message);
    }
  }
}

function saveData() {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function initDatabase() {
  loadData();

  const admins = [
    { fullName: 'Vertex Admin', email: 'admin@vertex.com', password: 'admin123' },
    { fullName: 'Rohit Yadav', email: 'rohityadav13915@gmail.com', password: 'admin123' },
    { fullName: 'Sandipto Pal', email: 'sandipto.pal@vertex.com', password: 'admin123' },
    { fullName: 'Arunava Pradhan', email: 'arunava.pradhan@vertex.com', password: 'admin123' }
  ];

  admins.forEach(admin => {
    const existing = data.users.find(u => u.email === admin.email);
    const hash = bcrypt.hashSync(admin.password, 10);
    if (existing) {
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        existing.password = hash;
        console.log(`Upgraded to admin: ${admin.email}`);
      }
    } else {
      data.users.push({
        id: data.nextId.users++,
        fullName: admin.fullName,
        email: admin.email,
        password: hash,
        role: 'admin',
        created_at: new Date().toISOString()
      });
      console.log(`Admin created: ${admin.email} / ${admin.password}`);
    }
  });

  saveData();
}

const db = {
  run: function(sql, params, callback) {
    const table = sql.match(/INSERT INTO (\w+)/)?.[1];
    if (table) {
      const id = data.nextId[table]++;
      const item = { id };
      
      if (table === 'users') {
        item.fullName = params[0];
        item.email = params[1];
        item.password = params[2];
        item.role = params[3] || 'user';
        item.created_at = new Date().toISOString();
      } else if (table === 'orders') {
        item.user_id = params[0];
        item.service_type = params[1];
        item.project_details = params[2];
        item.budget = params[3];
        item.status = 'pending';
        item.created_at = new Date().toISOString();
        item.updated_at = new Date().toISOString();
      } else if (table === 'contacts') {
        item.name = params[0];
        item.email = params[1];
        item.subject = params[2];
        item.message = params[3];
        item.created_at = new Date().toISOString();
      } else if (table === 'tickets') {
        item.user_id = params[0];
        item.name = params[1];
        item.email = params[2];
        item.category = params[3];
        item.subject = params[4];
        item.message = params[5];
        item.status = 'open';
        item.created_at = new Date().toISOString();
        item.updated_at = new Date().toISOString();
      } else if (table === 'chats') {
        item.name = params[0];
        item.email = params[1];
        item.message = params[2];
        item.created_at = new Date().toISOString();
      } else if (table === 'payments') {
        item.user_id = params[0];
        item.order_id = params[1];
        item.amount = params[2];
        item.method = params[3];
        item.status = params[4] || 'pending';
        item.transaction_id = params[5] || null;
        item.created_at = new Date().toISOString();
        item.updated_at = new Date().toISOString();
      }
      
      data[table].push(item);
      saveData();
      
      if (callback) {
        const context = { lastID: id, changes: 1 };
        callback.call(context, null);
      }
    } else if (sql.includes('UPDATE')) {
      if (sql.includes('orders')) {
        const orderId = params[1];
        const order = data.orders.find(o => o.id === orderId);
        if (order) {
          order.status = params[0];
          order.updated_at = new Date().toISOString();
          saveData();
        }
        if (callback) {
          const context = { changes: order ? 1 : 0 };
          callback.call(context, null);
        }
      } else if (sql.includes('tickets')) {
        const ticketId = params[1];
        const ticket = data.tickets.find(t => t.id === ticketId);
        if (ticket) {
          ticket.status = params[0];
          ticket.updated_at = new Date().toISOString();
          saveData();
        }
        if (callback) {
          const context = { changes: ticket ? 1 : 0 };
          callback.call(context, null);
        }
      } else if (sql.includes('payments')) {
        const paymentId = params[1];
        const payment = data.payments.find(p => p.id === paymentId);
        if (payment) {
          payment.status = params[0];
          payment.transaction_id = params[2] || payment.transaction_id;
          payment.updated_at = new Date().toISOString();
          saveData();
        }
        if (callback) {
          const context = { changes: payment ? 1 : 0 };
          callback.call(context, null);
        }
      }
    }
  },
  
  get: function(sql, params, callback) {
    if (typeof params === 'function') {
      callback = params;
      params = [];
    }
    
    let result = null;
    
    if (sql.includes('FROM users')) {
      if (sql.includes('WHERE email = ?')) {
        result = data.users.find(u => u.email === params[0]);
      } else if (sql.includes('WHERE id = ?')) {
        result = data.users.find(u => u.id === params[0]);
      } else if (sql.includes("role = 'admin'")) {
        result = data.users.find(u => u.role === 'admin');
      }
    }
    
    if (sql.includes('COUNT(*)')) {
      if (sql.includes('FROM users')) result = { totalUsers: data.users.length };
      else if (sql.includes('FROM orders')) result = { totalOrders: data.orders.length };
      else if (sql.includes('FROM contacts')) result = { totalContacts: data.contacts.length };
      else if (sql.includes('FROM tickets')) result = { totalTickets: data.tickets.length };
      else if (sql.includes('FROM chats')) result = { totalChats: data.chats.length };
      else if (sql.includes('FROM payments')) result = { totalPayments: data.payments.length };
    }

    if (sql.includes('FROM payments')) {
      if (sql.includes('WHERE id = ?')) {
        result = data.payments.find(p => p.id === params[0]);
      } else if (sql.includes('WHERE order_id = ?')) {
        result = data.payments.find(p => p.order_id === params[0]);
      }
    }
    
    if (callback) callback(null, result);
  },
  
  all: function(sql, params, callback) {
    if (typeof params === 'function') {
      callback = params;
      params = [];
    }
    
    let result = [];
    
    if (sql.includes('FROM users')) {
      result = data.users.map(u => ({ ...u }));
      if (sql.includes('ORDER BY created_at DESC')) {
        result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      }
    } else if (sql.includes('FROM orders')) {
      result = data.orders.map(o => ({ ...o }));
      if (sql.includes('JOIN users')) {
        result = result.map(o => {
          const user = data.users.find(u => u.id === o.user_id);
          return { ...o, fullName: user?.fullName || '', email: user?.email || '' };
        });
      }
      if (sql.includes('WHERE user_id = ?')) {
        result = result.filter(o => o.user_id === params[0]);
      }
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else if (sql.includes('FROM contacts')) {
      result = [...data.contacts].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else if (sql.includes('FROM tickets')) {
      result = data.tickets.map(t => ({ ...t }));
      if (sql.includes('WHERE user_id = ?')) {
        result = result.filter(t => t.user_id === params[0]);
      }
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else if (sql.includes('FROM chats')) {
      result = [...data.chats].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else if (sql.includes('FROM payments')) {
      result = data.payments.map(p => ({ ...p }));
      if (sql.includes('JOIN users')) {
        result = result.map(p => {
          const user = data.users.find(u => u.id === p.user_id);
          return { ...p, fullName: user?.fullName || '', email: user?.email || '' };
        });
      }
      if (sql.includes('JOIN orders')) {
        result = result.map(p => {
          const order = data.orders.find(o => o.id === p.order_id);
          return { ...p, service_type: order?.service_type || '', budget: order?.budget || '' };
        });
      }
      if (sql.includes('WHERE user_id = ?')) {
        result = result.filter(p => p.user_id === params[0]);
      }
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    
    if (callback) callback(null, result);
  }
};

initDatabase();

module.exports = db;

