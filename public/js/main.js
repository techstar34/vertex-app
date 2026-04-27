const API_URL = window.location.origin + '/api';

function getToken() {
  return localStorage.getItem('token');
}

function getUser() {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
}

function isLoggedIn() {
  return !!getToken();
}

function isAdmin() {
  const user = getUser();
  return user && user.role === 'admin';
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login.html';
}

function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

async function apiRequest(endpoint, options = {}) {
  const url = `${API_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  };

  const token = getToken();
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Something went wrong');
    }

    return data;
  } catch (error) {
    showToast(error.message, 'error');
    throw error;
  }
}

function updateNavigation() {
  const navLinks = document.querySelector('.nav-links');
  if (!navLinks) return;

  const user = getUser();
  const authLinks = navLinks.querySelectorAll('.auth-link');
  authLinks.forEach(link => link.remove());

  if (user) {
    const dashboardLink = document.createElement('li');
    dashboardLink.className = 'auth-link';
    dashboardLink.innerHTML = `<a href="${user.role === 'admin' ? '/admin.html' : '/dashboard.html'}">Dashboard</a>`;

    const logoutBtn = document.createElement('li');
    logoutBtn.className = 'auth-link';
    logoutBtn.innerHTML = `<a href="#" onclick="logout(); return false;" style="color: var(--neon-pink);">Logout</a>`;

    navLinks.appendChild(dashboardLink);
    navLinks.appendChild(logoutBtn);
  } else {
    const loginLink = document.createElement('li');
    loginLink.className = 'auth-link';
    loginLink.innerHTML = `<a href="/login.html">Login</a>`;

    const registerLink = document.createElement('li');
    registerLink.className = 'auth-link';
    registerLink.innerHTML = `<a href="/register.html" class="nav-btn">Register</a>`;

    navLinks.appendChild(loginLink);
    navLinks.appendChild(registerLink);
  }
}

function createParticles() {
  const container = document.querySelector('.particles');
  if (!container) return;

  for (let i = 0; i < 30; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    particle.style.left = Math.random() * 100 + '%';
    particle.style.animationDelay = Math.random() * 15 + 's';
    particle.style.animationDuration = (10 + Math.random() * 10) + 's';

    const colors = ['var(--neon-blue)', 'var(--neon-purple)', 'var(--neon-green)'];
    particle.style.background = colors[Math.floor(Math.random() * colors.length)];
    particle.style.boxShadow = `0 0 10px ${particle.style.background}`;

    container.appendChild(particle);
  }
}

function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
}

/* ===== CHAT WIDGET ===== */
function initChatWidget() {
  if (document.getElementById('chatWidget')) return;

  const chatHTML = `
    <div class="chat-widget" id="chatWidget">
      <div class="chat-box" id="chatBox">
        <div class="chat-header">
          <div class="chat-header-icon">🤖</div>
          <div class="chat-header-info">
            <h4>Vertex Assistant</h4>
            <p>● Online</p>
          </div>
        <div class="chat-messages" id="chatMessages">
          <div class="chat-message bot">
            Hello! Welcome to Vertex. How can I help you today? Feel free to ask about our services, pricing, or any questions you have!
          </div>
        <div class="chat-input-area">
          <input type="text" id="chatInput" placeholder="Type your message..." autocomplete="off">
          <button class="chat-send-btn" id="chatSendBtn">➤</button>
        </div>
      <button class="chat-toggle" id="chatToggle">
        <span class="chat-icon">💬</span>
        <span class="close-icon">✕</span>
      </button>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', chatHTML);

  const widget = document.getElementById('chatWidget');
  const toggle = document.getElementById('chatToggle');
  const box = document.getElementById('chatBox');
  const input = document.getElementById('chatInput');
  const sendBtn = document.getElementById('chatSendBtn');
  const messages = document.getElementById('chatMessages');

  let isOpen = false;

  toggle.addEventListener('click', () => {
    isOpen = !isOpen;
    widget.classList.toggle('open', isOpen);
    if (isOpen) {
      setTimeout(() => input.focus(), 300);
    }
  });

  function addMessage(text, sender) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-message ${sender}`;
    msgDiv.textContent = text;
    messages.appendChild(msgDiv);
    messages.scrollTop = messages.scrollHeight;
  }

  function showTyping() {
    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-message bot typing-indicator';
    typingDiv.id = 'typingIndicator';
    typingDiv.innerHTML = '<span></span><span></span><span></span>';
    messages.appendChild(typingDiv);
    messages.scrollTop = messages.scrollHeight;
  }

  function hideTyping() {
    const typing = document.getElementById('typingIndicator');
    if (typing) typing.remove();
  }

  async function sendMessage() {
    const text = input.value.trim();
    if (!text) return;

    addMessage(text, 'user');
    input.value = '';
    sendBtn.disabled = true;

    showTyping();

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: getUser()?.fullName || 'Guest',
          email: getUser()?.email || 'guest@vertex.com',
          message: text
        })
      });

      const data = await response.json();

      setTimeout(() => {
        hideTyping();
        const botResponse = generateBotResponse(text);
        addMessage(botResponse, 'bot');
        sendBtn.disabled = false;
      }, 1000);
    } catch (err) {
      hideTyping();
      addMessage('Sorry, I encountered an error. Please try again later.', 'bot');
      sendBtn.disabled = false;
    }
  }

  function generateBotResponse(text) {
    const lower = text.toLowerCase();
    if (lower.includes('price') || lower.includes('cost') || lower.includes('how much')) {
      return 'Our pricing starts at $299 for starter websites. We have packages for every budget. Check our Pricing section or visit /orders.html to book!';
    }
    if (lower.includes('service') || lower.includes('what do you do') || lower.includes('offer')) {
      return 'We offer Website Development, App Development, Server Maintenance, Digital Promotion, and Website Maintenance. Which one interests you?';
    }
    if (lower.includes('contact') || lower.includes('support') || lower.includes('help')) {
      return 'You can reach us at contact@vertex.com or create a support ticket at /contact.html. Our team is available 24/7!';
    }
    if (lower.includes('order') || lower.includes('book') || lower.includes('hire')) {
      return 'You can book a project at /orders.html. Just select your service type, describe your project, and choose your budget range!';
    }
    if (lower.includes('login') || lower.includes('account') || lower.includes('sign in')) {
      return 'You can login at /login.html or register at /register.html to access your dashboard and track your orders.';
    }
    if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
      return 'Hello there! How can I assist you with your project today?';
    }
    return 'Thanks for your message! Our team will review it. For detailed inquiries, please visit our Contact page or email us at contact@vertex.com.';
  }

  sendBtn.addEventListener('click', sendMessage);
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  updateNavigation();
  createParticles();
  initScrollAnimations();
  initChatWidget();
});
