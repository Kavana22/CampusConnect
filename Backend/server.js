require('dotenv').config();
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors());
app.use(express.json());

// Database connection
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME
});

// Test connection
db.connect((err) => {
    if (err) throw err;
    console.log('✅ MySQL Connected!');
});

// REGISTER (create user)
app.post('/register', async (req, res) => {
    const { name, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    
    db.query('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', 
        [name, email, hashedPassword], 
        (err, result) => {
            if (err) return res.status(400).json({ error: 'Email already exists' });
            res.json({ message: 'User created!' });
        }
    );
});

// LOGIN
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    
    db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
        if (err || results.length === 0) {
            return res.status(401).json({ error: 'Wrong email!' });
        }
        
        const user = results[0];
        const validPassword = await bcrypt.compare(password, user.password);
        
        if (!validPassword) {
            return res.status(401).json({ error: 'Wrong password!' });
        }
        
        const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET);
        res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
    });
});

// MIDDLEWARE - Check if user is logged in
const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No token!' });
    
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(401).json({ error: 'Invalid token!' });
        req.user = user;
        next();
    });
};

// GET ALL EVENTS
app.get('/events', (req, res) => {
    db.query(`
        SELECT e.*, u.name as organizer 
        FROM events e 
        LEFT JOIN users u ON e.created_by = u.id 
        ORDER BY e.event_date
    `, (err, results) => {
        if (err) throw err;
        res.json(results);
    });
});

// CREATE EVENT (only logged in users)
app.post('/events', verifyToken, (req, res) => {
    const { title, description, event_date } = req.body;
    db.query(
        'INSERT INTO events (title, description, event_date, created_by) VALUES (?, ?, ?, ?)',
        [title, description, event_date, req.user.id],
        (err) => {
            if (err) return res.status(400).json({ error: 'Error creating event' });
            res.json({ message: 'Event created!' });
        }
    );
});

// REGISTER FOR EVENT
app.post('/events/:id/register', verifyToken, (req, res) => {
    const eventId = req.params.id;
    
    db.query('SELECT * FROM registrations WHERE user_id = ? AND event_id = ?', 
        [req.user.id, eventId], (err, results) => {
            if (results.length > 0) {
                return res.status(400).json({ error: 'Already registered!' });
            }
            
            db.query(
                'INSERT INTO registrations (user_id, event_id) VALUES (?, ?)',
                [req.user.id, eventId],
                (err) => {
                    if (err) return res.status(400).json({ error: 'Registration failed' });
                    res.json({ message: 'Registered successfully!' });
                }
            );
        }
    );
});

app.listen(5000, () => {
    console.log('🚀 Server running on http://localhost:5000');
});
