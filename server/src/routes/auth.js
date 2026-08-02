import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
const TOKEN_EXPIRY = '7d';
const palette = ['#8b5cf6', '#14b8a6', '#f97316', '#0ea5e9', '#ec4899'];

const createToken = (user) =>
  jwt.sign({ userId: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: TOKEN_EXPIRY });

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required.' });
  }

  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) {
      return res.status(409).json({ message: 'Email already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const id = uuidv4();
    await pool.query('INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)', [id, name, email, passwordHash]);

    const defaultProjectId = uuidv4();
    const defaultProjectName = `${name.split(' ')[0] || 'My'} Project`;
    const color = palette[Math.floor(Math.random() * palette.length)];
    await pool.query('INSERT INTO projects (id, user_id, name, color) VALUES (?, ?, ?, ?)', [
      defaultProjectId,
      id,
      defaultProjectName,
      color,
    ]);

    const token = createToken({ id, email });
    res.status(201).json({ token });
  } catch (error) {
    console.error('Register error', error);
    res.status(500).json({ message: 'Could not create account.' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const [rows] = await pool.query('SELECT id, password_hash FROM users WHERE email = ?', [email]);
    if (!rows.length) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const user = rows[0];
    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const token = createToken({ id: user.id, email });
    res.json({ token });
  } catch (error) {
    console.error('Login error', error);
    res.status(500).json({ message: 'Could not sign in.' });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, created_at, total_tasks, completed_tasks, performance_rate FROM users WHERE id = ?',
      [req.user.userId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const user = rows[0];
    res.json({
      ...user,
      total_tasks: Number(user.total_tasks ?? 0),
      completed_tasks: Number(user.completed_tasks ?? 0),
      performance_rate: Number(user.performance_rate ?? 0),
    });
  } catch (error) {
    console.error('Me error', error);
    res.status(500).json({ message: 'Could not fetch profile.' });
  }
});

export default router;
