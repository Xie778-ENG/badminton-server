const express = require('express');
const router = express.Router();
const db = require('../database');

// 简单密码验证（生产环境请用 JWT）
const ADMIN_PASSWORD = 'admin123';

function authMiddleware(req, res, next) {
  const pwd = req.headers['x-admin-password'];
  if (pwd !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: '管理员密码错误' });
  }
  next();
}

// 更新比赛进程
router.put('/matches/:id/rounds', authMiddleware, (req, res) => {
  const { rounds } = req.body;
  db.prepare('UPDATE matches SET rounds = ? WHERE id = ?')
    .run(JSON.stringify(rounds), req.params.id);
  res.json({ success: true });
});

// 设置冠军
router.put('/matches/:id/champion', authMiddleware, (req, res) => {
  const { champion } = req.body;
  db.prepare('UPDATE matches SET champion = ? WHERE id = ?')
    .run(champion, req.params.id);
  res.json({ success: true });
});

// 创建新赛事
router.post('/matches', authMiddleware, (req, res) => {
  const { title, date, time, location, signupStart, signupEnd, maxPlayers, documents, rounds } = req.body;
  const result = db.prepare(`
    INSERT INTO matches (title, date, time, location, signup_start, signup_end, max_players, documents, rounds)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(title, date, time, location, signupStart, signupEnd, maxPlayers || 32,
    JSON.stringify(documents || []), JSON.stringify(rounds || []));
  res.json({ success: true, id: result.lastInsertRowid });
});

// 删除报名
router.delete('/players/:id', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM players WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;