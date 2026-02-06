const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

function validateEmail(email) {
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

function validatePhone(phone) {
    return /^\+?[0-9]{10}$/.test(phone);
}

function passwordRegex(password) {
    return /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/.test(password);
}

module.exports = function (upload) {
    const router = express.Router();

    router.post('/register', upload.single('profile_pic'), async (req, res) => {
        try {
            const { firstName, lastName, email, birthdate, phone, password } = req.body;
            // Required fields: firstName, email, password
            if (!firstName) return res.status(400).json({ error: 'First name required' });
            if (!email || !validateEmail(email)) return res.status(400).json({ error: 'Valid email required' });

            // Password policy: 8+ chars, 1 uppercase, 1 digit, 1 special
            if (!password || !passwordRegex(password)) return res.status(400).json({ error: 'Password does not meet complexity requirements' });

            // Optional fields: validate only if provided
            if (phone && !validatePhone(phone)) return res.status(400).json({ error: 'Invalid phone' });
            if (birthdate) {
                const birth = new Date(birthdate);
                if (isNaN(birth)) return res.status(400).json({ error: 'Invalid birthdate' });
            }

            const hashed = await bcrypt.hash(password, 10);
            const profilePicPath = req.file ? `/uploads/${req.file.filename}` : null;

            const result = await pool.query(
                'INSERT INTO users (first_name, last_name, email, profile_pic, birthdate, phone, password_hash) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, email, first_name, last_name, profile_pic, birthdate, phone',
                [firstName || null, lastName || null, email, profilePicPath, birthdate || null, phone || null, hashed]
            );
            const user = result.rows[0];
            res.json({ user });
        } catch (err) {
            console.error(err);
            if (err.code === '23505') return res.status(400).json({ error: 'Email already exists' });
            res.status(500).json({ error: 'Server error' });
        }
    });

    router.post('/login', async (req, res) => {
        try {
            const { email, password } = req.body;
            if (!validateEmail(email)) return res.status(400).json({ error: 'Invalid email' });
            const q = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
            const user = q.rows[0];
            if (!user) return res.status(400).json({ error: 'Invalid credentials' });
            const ok = await bcrypt.compare(password, user.password_hash);
            if (!ok) return res.status(400).json({ error: 'Invalid credentials' });

            const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
            res.json({ token, user: { id: user.id, email: user.email, first_name: user.first_name, last_name: user.last_name, profile_pic: user.profile_pic, birthdate: user.birthdate, phone: user.phone } });
        } catch (err) {
            console.error(err);
            res.status(500).json({ error: 'Server error' });
        }
    });

    return router;
};
