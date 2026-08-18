const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const db = require('../database');

// 图片上传配置
const storage = multer.diskStorage({
  destination: path.join(__dirname, '../uploads'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + '-' + Math.random().toString(36).slice(2, 8) + ext);
  }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// 单打报名
router.post('/single', upload.single('studentCard'), async (req, res) => {
  try {
    const { matchId, name, grade, className, age } = req.body;
    const studentCard = req.file ? '/uploads/' + req.file.filename : '';

    if (!matchId || !name || !grade || !className || !age) {
      return res.status(400).json({ error: '请填写完整信息' });
    }

    // 检查是否满员
    const match = await db.getMatchById(matchId);
    if (!match) return res.status(404).json({ error: '赛事不存在' });

    const players = await db.getPlayersByMatch(matchId);
    if (players.length >= match.max_players) {
      return res.status(400).json({ error: '报名已满' });
    }

    await db.addPlayer({
      match_id: matchId,
      name,
      grade,
      class_name: className,
      age,
      type: 'single',
      student_card: studentCard
    });

    res.json({ success: true, message: '单打报名成功' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 团体报名
router.post('/team', upload.array('studentCards', 4), async (req, res) => {
  try {
    const { matchId, teamName } = req.body;
    const names = req.body.names;
    const grades = req.body.grades;
    const classNames = req.body.classNames;
    const ages = req.body.ages;

    if (!matchId || !teamName || !names || names.length !== 4) {
      return res.status(400).json({ error: '请填写完整的团体信息' });
    }

    // 检查是否满员
    const match = await db.getMatchById(matchId);
    if (!match) return res.status(404).json({ error: '赛事不存在' });

    const existingPlayers = await db.getPlayersByMatch(matchId);
    if (existingPlayers.length + 4 > match.max_players) {
      return res.status(400).json({ error: '报名已满，剩余名额不足4人' });
    }

    for (let i = 0; i < 4; i++) {
      const card = req.files && req.files[i] ? '/uploads/' + req.files[i].filename : '';
      await db.addPlayer({
        match_id: matchId,
        name: names[i],
        grade: grades[i],
        class_name: classNames[i],
        age: ages[i],
        type: 'team',
        team_name: teamName,
        student_card: card
      });
    }

    res.json({ success: true, message: '团体报名成功' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;