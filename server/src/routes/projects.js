import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name, color, created_at FROM projects WHERE user_id = ? ORDER BY created_at ASC', [
      req.user.userId,
    ]);
    res.json(rows);
  } catch (error) {
    console.error('Projects GET', error);
    res.status(500).json({ message: 'Unable to fetch projects.' });
  }
});

router.post('/', async (req, res) => {
  const { name, color } = req.body;
  if (!name) return res.status(400).json({ message: 'Project name is required.' });
  try {
    const id = uuidv4();
    const projectColor = color ?? '#8b5cf6';
    await pool.query('INSERT INTO projects (id, user_id, name, color) VALUES (?, ?, ?, ?)', [
      id,
      req.user.userId,
      name,
      projectColor,
    ]);
    res.status(201).json({ id, name, color: projectColor });
  } catch (error) {
    console.error('Projects POST', error);
    res.status(500).json({ message: 'Unable to create project.' });
  }
});

router.patch('/:projectId', async (req, res) => {
  const { projectId } = req.params;
  const { name, color } = req.body;
  if (!name && !color) return res.status(400).json({ message: 'Nothing to update.' });
  try {
    const [rows] = await pool.query('SELECT id FROM projects WHERE id = ? AND user_id = ?', [
      projectId,
      req.user.userId,
    ]);
    if (!rows.length) return res.status(404).json({ message: 'Project not found.' });

    const updates = [];
    const params = [];
    if (name) {
      updates.push('name = ?');
      params.push(name);
    }
    if (color) {
      updates.push('color = ?');
      params.push(color);
    }
    params.push(projectId, req.user.userId);
    await pool.query(`UPDATE projects SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`, params);
    res.json({ id: projectId, ...(name ? { name } : {}), ...(color ? { color } : {}) });
  } catch (error) {
    console.error('Projects PATCH', error);
    res.status(500).json({ message: 'Unable to update project.' });
  }
});

router.delete('/:projectId', async (req, res) => {
  const { projectId } = req.params;
  try {
    const [result] = await pool.query('DELETE FROM projects WHERE id = ? AND user_id = ?', [
      projectId,
      req.user.userId,
    ]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Project not found.' });
    res.status(204).send();
  } catch (error) {
    console.error('Projects DELETE', error);
    res.status(500).json({ message: 'Unable to delete project.' });
  }
});

export default router;
