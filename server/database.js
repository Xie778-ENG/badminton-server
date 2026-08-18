const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'badminton.db'));

// 开启 WAL 模式提升性能
db.pragma('journal_mode = WAL');

// 建表
db.exec(`
  CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    location TEXT NOT NULL,
    signup_start TEXT NOT NULL,
    signup_end TEXT NOT NULL,
    max_players INTEGER NOT NULL DEFAULT 32,
    champion TEXT DEFAULT '',
    documents TEXT DEFAULT '[]',
    rounds TEXT DEFAULT '[]',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    grade TEXT NOT NULL,
    class_name TEXT NOT NULL,
    age TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('single','team')),
    team_name TEXT DEFAULT '',
    student_card TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (match_id) REFERENCES matches(id)
  );
`);

// 插入示例数据（仅首次运行）
const count = db.prepare('SELECT COUNT(*) as c FROM matches').get().c;
if (count === 0) {
  const insertMatch = db.prepare(`
    INSERT INTO matches (title, date, time, location, signup_start, signup_end, max_players, documents, rounds)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertMatch.run(
    '万宁市第二中学初中部男子交流赛',
    '2026-08-20', '8:00',
    '万宁市文化体育广场体育馆',
    '2026-08-10 08:00', '2026-08-19 18:00',
    32,
    JSON.stringify([
      { name: '比赛规则说明.pdf', icon: '📕', url: '' },
      { name: '赛程安排表.pdf', icon: '📗', url: '' },
      { name: '参赛须知.docx', icon: '📘', url: '' }
    ]),
    JSON.stringify([
      { name: '32强赛', status: 'pending', result: '' },
      { name: '16强赛', status: 'pending', result: '' },
      { name: '8强赛', status: 'pending', result: '' },
      { name: '半决赛', status: 'pending', result: '' },
      { name: '决赛', status: 'pending', result: '' }
    ])
  );

  // 插入示例选手
  const insertPlayer = db.prepare(`
    INSERT INTO players (match_id, name, grade, class_name, age, type) VALUES (1,?,?,?,?,?)
  `);
  const samplePlayers = [
    ['张三','初二','3班','14','single'],
    ['李四','初一','1班','13','single'],
    ['王五','初二','5班','14','single'],
    ['赵六','初三','2班','15','single'],
  ];
  const tx = db.transaction(() => {
    for (const p of samplePlayers) insertPlayer.run(...p);
  });
  tx();

  console.log('✅ 示例数据已插入');
}

module.exports = db;