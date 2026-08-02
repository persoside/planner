import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

const refreshUserPerformance = async (userId) => {
  const [[stats]] = await pool.query(
    `SELECT
       COUNT(tasks.id) AS total_tasks,
       SUM(CASE WHEN tasks.status = 'done' THEN 1 ELSE 0 END) AS completed_tasks
     FROM tasks
     INNER JOIN projects ON tasks.project_id = projects.id
     WHERE projects.user_id = ?`,
    [userId]
  );

  const totalTasks = Number(stats?.total_tasks ?? 0);
  const completedTasks = Number(stats?.completed_tasks ?? 0);
  const performanceRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  await pool.query(
    'UPDATE users SET total_tasks = ?, completed_tasks = ?, performance_rate = ? WHERE id = ?',
    [totalTasks, completedTasks, performanceRate, userId]
  );
};

const mapTaskRow = (row) => ({
  id: row.id,
  projectId: row.project_id,
  title: row.title,
  status: row.status,
  priority: row.priority,
  assignee: row.assignee ?? undefined,
  dueDate: row.due_date ? new Date(row.due_date).toISOString() : undefined,
  custom: row.custom_json ? JSON.parse(row.custom_json) : undefined,
  pomodoroCount: row.pomodoro_count ?? 0,
  createdAt: row.created_at,
});

const getTaskById = async (taskId, userId) => {
  const [rows] = await pool.query(
    `SELECT tasks.*
     FROM tasks
     INNER JOIN projects ON tasks.project_id = projects.id
     WHERE tasks.id = ? AND projects.user_id = ?`,
    [taskId, userId]
  );
  return rows[0] ? mapTaskRow(rows[0]) : null;
};

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT tasks.*
       FROM tasks
       INNER JOIN projects ON tasks.project_id = projects.id
       WHERE projects.user_id = ?
       ORDER BY tasks.created_at DESC`,
      [req.user.userId]
    );
    res.json(rows.map(mapTaskRow));
  } catch (error) {
    console.error('Tasks GET', error);
    res.status(500).json({ message: 'Unable to fetch tasks.' });
  }
});

router.post('/', async (req, res) => {
  const { title, projectId, status = 'todo', priority = 'medium', assignee, dueDate, custom } = req.body;
  if (!title) return res.status(400).json({ message: 'Task title is required.' });

  try {
    const projectToUse = projectId;
    if (!projectToUse) {
      return res.status(400).json({ message: 'projectId is required.' });
    }

    const [projectRows] = await pool.query('SELECT id FROM projects WHERE id = ? AND user_id = ?', [
      projectToUse,
      req.user.userId,
    ]);
    if (!projectRows.length) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const id = uuidv4();
    await pool.query(
      `INSERT INTO tasks (id, project_id, title, status, priority, assignee, due_date, custom_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
       ,
      [
        id,
        projectToUse,
        title,
        status,
        priority,
        assignee ?? null,
        dueDate ? new Date(dueDate) : null,
        custom ? JSON.stringify(custom) : null,
      ]
    );

    const task = await getTaskById(id, req.user.userId);
    await refreshUserPerformance(req.user.userId);
    res.status(201).json(task);
  } catch (error) {
    console.error('Tasks POST', error);
    res.status(500).json({ message: 'Unable to create task.' });
  }
});

router.patch('/:taskId', async (req, res) => {
  const { taskId } = req.params;
  const updates = req.body;

  try {
    const task = await getTaskById(taskId, req.user.userId);
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const fields = [];
    const params = [];
    if (updates.title !== undefined) {
      fields.push('title = ?');
      params.push(updates.title);
    }
    if (updates.status !== undefined) {
      fields.push('status = ?');
      params.push(updates.status);
    }
    if (updates.priority !== undefined) {
      fields.push('priority = ?');
      params.push(updates.priority);
    }
    if (updates.assignee !== undefined) {
      fields.push('assignee = ?');
      params.push(updates.assignee);
    }
    if (updates.dueDate !== undefined) {
      fields.push('due_date = ?');
      params.push(updates.dueDate ? new Date(updates.dueDate) : null);
    }
    if (updates.custom !== undefined) {
      fields.push('custom_json = ?');
      params.push(updates.custom ? JSON.stringify(updates.custom) : null);
    }
    if (updates.pomodoroCount !== undefined) {
      fields.push('pomodoro_count = ?');
      params.push(updates.pomodoroCount);
    }
    if (updates.projectId) {
      const [projectRows] = await pool.query('SELECT id FROM projects WHERE id = ? AND user_id = ?', [
        updates.projectId,
        req.user.userId,
      ]);
      if (!projectRows.length) return res.status(404).json({ message: 'New project not found.' });
      fields.push('project_id = ?');
      params.push(updates.projectId);
    }

    if (!fields.length) return res.status(400).json({ message: 'Nothing to update.' });

    params.push(taskId);
    await pool.query(`UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`, params);
    const updated = await getTaskById(taskId, req.user.userId);
    await refreshUserPerformance(req.user.userId);
    res.json(updated);
  } catch (error) {
    console.error('Tasks PATCH', error);
    res.status(500).json({ message: 'Unable to update task.' });
  }
});

router.delete('/:taskId', async (req, res) => {
  const { taskId } = req.params;
  try {
    const task = await getTaskById(taskId, req.user.userId);
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    await pool.query('DELETE FROM tasks WHERE id = ?', [taskId]);
    await refreshUserPerformance(req.user.userId);
    res.status(204).send();
  } catch (error) {
    console.error('Tasks DELETE', error);
    res.status(500).json({ message: 'Unable to delete task.' });
  }
});

export default router;
