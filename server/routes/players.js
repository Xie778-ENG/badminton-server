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
router.post('/single', upload.single('studentCard'), (req, res) => {
  const { matchId, name, grade, className, age } = req.body;
  const studentCard = req.file ? '/uploads/' + req.file.filename : '';

  if (!matchId || !name || !grade || !className || !age) {
    return res.status(400).json({ error: '请填写完整信息' });
  }

  // 检查是否满员
  const match = db.prepare('SELECT max_players FROM matches WHERE id = ?').get(matchId);
  const count = db.prepare('SELECT COUNT(*) as c FROM players WHERE match_id = ?').get(matchId).c;
  if (count >= match.max_players) {
    return res.status(400).json({ error: '报名已满' });
  }

  db.prepare(`
    INSERT INTO players (match_id, name, grade, class_name, age, type, student_card)
    VALUES (?, ?, ?, ?, ?, 'single', ?)
  `).run(matchId, name, grade, className, age, studentCard);

  res.json({ success: true, message: '单打报名成功' });
});

// 团体报名
router.post('/team', upload.array('studentCards', 4), (req, res) => {
  const { matchId, teamName } = req.body;
  const names = req.body.names;     // 数组
  const grades = req.body.grades;   // 数组
  const classNames = req.body.classNames; // 数组
  const ages = req.body.ages;       // 数组

  if (!matchId || !teamName || !names || names.length !== 4) {
    return res.status(400).json({ error: '请填写完整的团体信息' });
  }

  const tx = db.transaction(() => {
    for (let i = 0; i < 4; i++) {
      const card = req.files[i] ? '/uploads/' + req.files[i].filename : '';
      db.prepare(`
        INSERT INTO players (match_id, name, grade, class_name, age, type, team_name, student_card)
        VALUES (?, ?, ?, ?, ?, 'team', ?, ?)
      `).run(matchId, names[i], grades[i], classNames[i], ages[i], teamName, card);
    }
  });
  tx();

  res.json({ success: true, message: '团体报名成功' });
});

module.exports = router;