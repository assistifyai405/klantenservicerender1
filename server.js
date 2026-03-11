const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static('public'));

// Database setup
const db = new sqlite3.Database('./database.sqlite');

// Create tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    name TEXT,
    plan TEXT DEFAULT 'free',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS chatbots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    name TEXT,
    website_url TEXT,
    api_key TEXT UNIQUE,
    welcome_message TEXT DEFAULT 'Hallo! Hoe kan ik je helpen?',
    color TEXT DEFAULT '#3B82F6',
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chatbot_id INTEGER,
    visitor_id TEXT,
    messages TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chatbot_id) REFERENCES chatbots(id)
  )`);
});

// Auth middleware
function authMiddleware(req, res, next) {
  const token = req.cookies.token;
  if (!token) return res.redirect('/login');
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'geheim123');
    req.user = decoded;
    next();
  } catch {
    res.redirect('/login');
  }
}

// Page Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'register.html'));
});

app.get('/dashboard', authMiddleware, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'dashboard.html'));
});

app.get('/dashboard/chatbots', authMiddleware, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'dashboard.html'));
});

app.get('/dashboard/chatbots/new', authMiddleware, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'new-chatbot.html'));
});

app.get('/dashboard/billing', authMiddleware, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'billing.html'));
});

// API - Register
app.post('/api/register', async (req, res) => {
  const { name, email, password } = req.body;
  
  const hashedPassword = await bcrypt.hash(password, 10);
  
  db.run('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', 
    [name, email, hashedPassword], 
    function(err) {
      if (err) {
        return res.status(400).json({ error: 'Email bestaat al' });
      }
      
      const token = jwt.sign({ userId: this.lastID, email }, process.env.JWT_SECRET || 'geheim123');
      res.cookie('token', token, { httpOnly: true });
      res.json({ success: true });
    }
  );
});

// API - Login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  
  db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
    if (err || !user) {
      return res.status(401).json({ error: 'Ongeldige inloggegevens' });
    }
    
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: 'Ongeldige inloggegevens' });
    }
    
    const token = jwt.sign({ userId: user.id, email }, process.env.JWT_SECRET || 'geheim123');
    res.cookie('token', token, { httpOnly: true });
    res.json({ success: true });
  });
});

// API - Logout
app.get('/api/logout', (req, res) => {
  res.clearCookie('token');
  res.redirect('/');
});

// API - Get user
app.get('/api/user', authMiddleware, (req, res) => {
  db.get('SELECT id, name, email, plan FROM users WHERE id = ?', [req.user.userId], (err, user) => {
    res.json(user);
  });
});

// API - Create chatbot
app.post('/api/chatbots', authMiddleware, (req, res) => {
  const { name, websiteUrl } = req.body;
  const apiKey = 'ak_' + Math.random().toString(36).substring(2, 15);
  
  db.run('INSERT INTO chatbots (user_id, name, website_url, api_key) VALUES (?, ?, ?, ?)',
    [req.user.userId, name, websiteUrl, apiKey],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, apiKey });
    }
  );
});

// API - Get chatbots
app.get('/api/chatbots', authMiddleware, (req, res) => {
  db.all('SELECT * FROM chatbots WHERE user_id = ?', [req.user.userId], (err, rows) => {
    res.json(rows);
  });
});

// API - Chat (voor de widget)
app.post('/api/chat', async (req, res) => {
  const { message, apiKey } = req.body;
  
  db.get('SELECT * FROM chatbots WHERE api_key = ? AND is_active = 1', [apiKey], async (err, chatbot) => {
    if (err || !chatbot) {
      return res.status(404).json({ error: 'Chatbot niet gevonden' });
    }
    
    // Hier komt de AI response
    const response = `Bedankt voor je bericht: "${message}". Dit is een demo response.`;
    
    res.json({ response });
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server draait op port ${PORT}`);
});
