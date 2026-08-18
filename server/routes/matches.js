const express = require('express');
const router = express.Router();
const db = require('../database');

// 获取所有赛事列表
router.get('/', (req, res) => {
  const matches = db.prepare('SELECT * FROM matches ORDER BY signup_start DESC').all();
  const result = matches.map(m => ({
    ...m,
    documents: JSON.parse(m.documents || '[]'),
    rounds: JSON.parse(m.rounds || '[]'),
    players: db.prepare('SELECT COUNT(*) as c FROM players WHERE match_id = ?').get(m.id).c,
    signupStart: m.signup_start,
    signupEnd: m.signup_end,
    maxPlayers: m.max_players,
    className: undefined // 清理字段
  }));
  res.json(result);
});

// 获取单个赛事详情
router.get('/:id', (req, res) => {
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(req.params.id);
  if (!match) return res.status(404).json({ error: '赛事不存在' });

  const players = db.prepare('SELECT * FROM players WHERE match_id = ? ORDER BY created_at').all(req.params.id);

  res.json({
    ...match,
    documents: JSON.parse(match.documents || '[]'),
    rounds: JSON.parse(match.rounds || '[]'),
    players: players.length,
    maxPlayers: match.max_players,
    signupStart: match.signup_start,
    signupEnd: match.signup_end,
    registeredPlayers: players.map(p => ({
      name: p.type === 'team' && p.team_name ? p.team_name + '-' + p.name : p.name,
      grade: p.grade,
      className: p.class_name,
      age: p.age,
      type: p.type
    }))
  });
});

module.exports = router;