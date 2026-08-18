const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// 确保 uploads 目录存在
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

// 路由
app.use('/api/matches', require('./routes/matches'));
app.use('/api/players', require('./routes/players'));
app.use('/api/admin', require('./routes/admin'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🏸 羽毛球赛事服务器已启动: http://localhost:${PORT}`);
  console.log(`📋 API文档:`);
  console.log(`   GET  /api/matches          获取赛事列表`);
  console.log(`   GET  /api/matches/:id      获取赛事详情+报名列表`);
  console.log(`   POST /api/players/single   单打报名`);
  console.log(`   POST /api/players/team     团体报名`);
  console.log(`   PUT  /api/admin/matches/:id/rounds    更新进程`);
  console.log(`   PUT  /api/admin/matches/:id/champion  设置冠军`);
  console.log(`   POST /api/admin/matches               创建赛事`);
});