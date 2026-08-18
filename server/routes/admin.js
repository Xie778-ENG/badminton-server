const express = require('express');
const router = express.Router();
const db = require('../database');

// 简单密码验证（生产环境请用 JWT）
const ADMIN_PASSWORD = 'sosqwq123';

function authMiddleware(req, res, next) {
  const pwd = req.headers['x-admin-password'];
  if (pwd !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: '管理员密码错误' });
  }
  next();
}

// 更新比赛进程
router.put('/matches/:id/rounds', authMiddleware, async (req, res) => {
  try {
    const { rounds } = req.body;
    await db.updateMatch(req.params.id, { rounds });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 设置冠军
router.put('/matches/:id/champion', authMiddleware, async (req, res) => {
  try {
    const { champion } = req.body;
    await db.updateMatch(req.params.id, { champion });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 创建新赛事
router.post('/matches', authMiddleware, async (req, res) => {
  try {
    const { title, date, time, location, signupStart, signupEnd, maxPlayers, documents, rounds } = req.body;
    const result = await db.createMatch({
      title,
      date,
      time,
      location,
      signup_start: signupStart,
      signup_end: signupEnd,
      max_players: maxPlayers || 32,
      documents: documents || [],
      rounds: rounds || []
    });
    res.json({ success: true, id: result.id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 删除报名
router.delete('/players/:id', authMiddleware, async (req, res) => {
  try {
    await db.deletePlayer(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;