const express = require('express');
const router = express.Router();
const db = require('../database');

// 安全解析：可能是数组也可能是字符串
function safeParse(val, fallback = []) {
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') {
        try { return JSON.parse(val); } catch (e) { return fallback; }
    }
    return fallback;
}

// 获取所有赛事列表
router.get('/', async (req, res) => {
    try {
        const matches = await db.getMatches();
        const result = await Promise.all(matches.map(async (m) => {
            const players = await db.getPlayersByMatch(m.id);
            return {
                ...m,
                documents: safeParse(m.documents),
                rounds: safeParse(m.rounds),
                players: players.length,
                signupStart: m.signup_start,
                signupEnd: m.signup_end,
                maxPlayers: m.max_players
            };
        }));
        res.json(result);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// 获取单个赛事详情
router.get('/:id', async (req, res) => {
    try {
        const match = await db.getMatchById(req.params.id);
        if (!match) return res.status(404).json({ error: '赛事不存在' });

        const players = await db.getPlayersByMatch(req.params.id);

        res.json({
            ...match,
            documents: safeParse(match.documents),
            rounds: safeParse(match.rounds),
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
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;