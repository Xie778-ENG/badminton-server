const http = require('http');
const fs = require('fs');
const path = require('path');

// ========== 配置 ==========
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

// 支持 Railway Volume 持久化：如果设置了 DATA_DIR 环境变量就用它，否则用当前目录
const DATA_DIR = process.env.DATA_DIR || __dirname;
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DATA_FILE = path.join(DATA_DIR, 'data.json');

// 前端静态文件目录（H5编译产物放在这里）
const PUBLIC_DIR = path.join(__dirname, 'public');

// 确保 uploads 目录存在
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// 确保 data.json 存在
if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ matches: [] }, null, 2), 'utf-8');
    console.log('📄 已创建本地数据文件 data.json');
}

// ========== 本地 JSON 数据读写 ==========
function loadData() {
    return new Promise((resolve) => {
        try {
            const raw = fs.readFileSync(DATA_FILE, 'utf-8');
            const parsed = JSON.parse(raw);
            resolve(parsed && Array.isArray(parsed.matches) ? parsed : { matches: [] });
        } catch (e) {
            console.error('读取数据失败:', e.message);
            resolve({ matches: [] });
        }
    });
}

function saveData(data) {
    return new Promise((resolve, reject) => {
        try {
            const tmp = DATA_FILE + '.tmp';
            fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
            fs.renameSync(tmp, DATA_FILE);
            resolve();
        } catch (e) {
            console.error('保存数据失败:', e.message);
            reject(e);
        }
    });
}

// ========== 工具函数 ==========
function sendJSON(res, statusCode, data) {
    const body = JSON.stringify(data);
    res.writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, x-admin-password',
        'Content-Length': Buffer.byteLength(body)
    });
    res.end(body);
}

function checkAdmin(req) {
    return req.headers['x-admin-password'] === ADMIN_PASSWORD;
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

function getMimeType(filename) {
    const ext = path.extname(filename).toLowerCase();
    const types = {
        '.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png',
        '.gif':'image/gif','.webp':'image/webp','.bmp':'image/bmp',
        '.pdf':'application/pdf','.doc':'application/msword',
        '.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        '.xls':'application/vnd.ms-excel',
        '.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        '.ppt':'application/vnd.ms-powerpoint',
        '.pptx':'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        '.txt':'text/plain','.zip':'application/zip',
        '.html':'text/html','.css':'text/css','.js':'application/javascript',
        '.json':'application/json','.svg':'image/svg+xml','.ico':'image/x-icon',
        '.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf'
    };
    return types[ext] || 'application/octet-stream';
}

// ========== multipart 解析 ==========
function parseMultipart(req) {
    return new Promise((resolve, reject) => {
        const contentType = req.headers['content-type'] || '';
        const boundaryMatch = contentType.match(/boundary=(.+)/);
        if (!boundaryMatch) {
            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', () => {
                try { resolve({ fields: JSON.parse(body), files: [] }); }
                catch (e) { resolve({ fields: {}, files: [] }); }
            });
            return;
        }
        const boundary = '--' + boundaryMatch[1];
        const chunks = [];
        req.on('data', chunk => chunks.push(chunk));
        req.on('end', () => {
            const buffer = Buffer.concat(chunks);
            const fields = {};
            const files = [];
            const parts = buffer.toString('binary').split(boundary);
            for (let i = 1; i < parts.length; i++) {
                const part = parts[i];
                if (part.trim() === '--' || part.trim() === '') continue;
                const headerEnd = part.indexOf('\r\n\r\n');
                if (headerEnd < 0) continue;
                const headerSection = part.substring(0, headerEnd);
                let bodySection = part.substring(headerEnd + 4);
                if (bodySection.endsWith('\r\n')) bodySection = bodySection.substring(0, bodySection.length - 2);
                const nameMatch = headerSection.match(/name="([^"]+)"/);
                const filenameMatch = headerSection.match(/filename="([^"]+)"/);
                if (!nameMatch) continue;
                const fieldName = nameMatch[1];
                if (filenameMatch && filenameMatch[1]) {
                    const originalName = filenameMatch[1];
                    const ext = path.extname(originalName);
                    const savedName = generateId() + ext;
                    const savedPath = path.join(UPLOAD_DIR, savedName);
                    const partBuf = Buffer.from(part, 'binary');
                    const fileData = partBuf.slice(headerEnd + 4, partBuf.length - 2);
                    fs.writeFileSync(savedPath, fileData);
                    files.push({
                        fieldName, originalName, savedName,
                        size: fileData.length, mimetype: getMimeType(originalName)
                    });
                } else {
                    fields[fieldName] = bodySection.trim();
                }
            }
            resolve({ fields, files });
        });
        req.on('error', reject);
    });
}

// ========== 路由 ==========
async function handleRequest(req, res) {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = url.pathname;
    const method = req.method;

    // ===== CORS 跨域预检 =====
    if (method === 'OPTIONS') {
        res.writeHead(200, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, x-admin-password'
        });
        res.end();
        return;
    }

    // ===== 🆕 前端静态文件服务（部署时用）=====
    // 如果不是 /api/ 也不是 /uploads/，就尝试从 public/ 目录返回前端页面
    if (!pathname.startsWith('/api/') && !pathname.startsWith('/uploads/')) {
        let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
        // 如果请求的文件不存在，返回 index.html（SPA 单页应用 fallback）
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
            filePath = path.join(PUBLIC_DIR, 'index.html');
        }
        if (fs.existsSync(filePath)) {
            const mime = getMimeType(filePath);
            const stat = fs.statSync(filePath);
            res.writeHead(200, {
                'Content-Type': mime + '; charset=utf-8',
                'Content-Length': stat.size,
                'Cache-Control': 'no-cache'
            });
            fs.createReadStream(filePath).pipe(res);
            return;
        }
        // public 目录里也没有 index.html，说明还没放前端文件
        sendJSON(res, 404, { error: '前端页面未部署，请将 H5 编译产物放到 public/ 目录' });
        return;
    }

    // ===== /uploads/ 文件下载 =====
    if (pathname.startsWith('/uploads/')) {
        const filename = path.basename(pathname);
        const filepath = path.join(UPLOAD_DIR, filename);
        if (fs.existsSync(filepath)) {
            const mime = getMimeType(filename);
            const stat = fs.statSync(filepath);
            const isImage = mime.startsWith('image/');
            res.writeHead(200, {
                'Content-Type': mime, 'Content-Length': stat.size,
                'Access-Control-Allow-Origin': '*',
                'Content-Disposition': isImage ? 'inline' : `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`
            });
            fs.createReadStream(filepath).pipe(res);
        } else {
            sendJSON(res, 404, { error: '文件不存在' });
        }
        return;
    }

    const data = await loadData();

    try {
        // GET /api/matches
        if (pathname === '/api/matches' && method === 'GET') {
            sendJSON(res, 200, data.matches);
            return;
        }

        // GET /api/matches/:id
        const matchDetailMatch = pathname.match(/^\/api\/matches\/([^\/]+)$/);
        if (matchDetailMatch && method === 'GET') {
            const match = data.matches.find(m => m.id === matchDetailMatch[1]);
            if (!match) { sendJSON(res, 404, { error: '赛事不存在' }); return; }
            sendJSON(res, 200, match);
            return;
        }

        // POST /api/matches/:id/signup
        const signupMatch = pathname.match(/^\/api\/matches\/([^\/]+)\/signup$/);
        if (signupMatch && method === 'POST') {
            const match = data.matches.find(m => m.id === signupMatch[1]);
            if (!match) { sendJSON(res, 404, { error: '赛事不存在' }); return; }
            if (match.cancelled) { sendJSON(res, 400, { error: '该赛事已取消' }); return; }
            let body;
            const ct = req.headers['content-type'] || '';
            if (ct.includes('multipart')) {
                const parsed = await parseMultipart(req); body = parsed.fields;
            } else {
                body = await new Promise(r => { let d=''; req.on('data',c=>d+=c); req.on('end',()=>{try{r(JSON.parse(d))}catch(e){r({})}}); });
            }
            if (!body.name||!body.grade||!body.className||!body.age) { sendJSON(res,400,{error:'请填写完整信息'}); return; }
            if (!match.registeredPlayers) match.registeredPlayers = [];
            if (match.registeredPlayers.length >= match.maxPlayers) { sendJSON(res,400,{error:'报名人数已满'}); return; }
            const player = { id:generateId(), name:body.name, grade:body.grade, className:body.className, age:parseInt(body.age), type:body.type||'single', signupTime:new Date().toISOString() };
            match.registeredPlayers.push(player);
            match.players = match.registeredPlayers.length;
            await saveData(data);
            sendJSON(res, 200, { success:true, player });
            return;
        }

        // POST /api/admin/matches （创建）
        if (pathname === '/api/admin/matches' && method === 'POST') {
            if (!checkAdmin(req)) { sendJSON(res,401,{error:'密码错误'}); return; }
            let body;
            const ct = req.headers['content-type'] || '';
            if (ct.includes('multipart')) {
                const parsed = await parseMultipart(req); body = parsed.fields;
                if (parsed.files.length > 0) body._files = parsed.files.map(f=>({name:f.originalName,url:'/uploads/'+f.savedName,size:f.size,type:f.mimetype}));
            } else {
                body = await new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{r(JSON.parse(d))}catch(e){r({})}});});
            }
            if (!body.title) { sendJSON(res,400,{error:'请填写赛事名称'}); return; }
            const newMatch = {
                id:generateId(), title:body.title, date:body.date||'', time:body.time||'8:00',
                location:body.location||'', signupStart:body.signupStart||'', signupEnd:body.signupEnd||'',
                maxPlayers:parseInt(body.maxPlayers)||32, players:0, champion:'', cancelled:false, cancelReason:'',
                documents:body._files||body.documents||[],
                rounds:body.rounds||[{name:'32强赛',status:'pending',result:''},{name:'16强赛',status:'pending',result:''},{name:'8强赛',status:'pending',result:''},{name:'半决赛',status:'pending',result:''},{name:'决赛',status:'pending',result:''}],
                registeredPlayers:[], createdAt:new Date().toISOString()
            };
            data.matches.push(newMatch);
            await saveData(data);
            sendJSON(res, 200, { success:true, ...newMatch });
            return;
        }

        // PUT /api/admin/matches/:id/cancel
        const cancelRoute = pathname.match(/^\/api\/admin\/matches\/([^\/]+)\/cancel$/);
        if (cancelRoute && method === 'PUT') {
            if (!checkAdmin(req)) { sendJSON(res,401,{error:'密码错误'}); return; }
            const match = data.matches.find(m=>m.id===cancelRoute[1]);
            if (!match) { sendJSON(res,404,{error:'赛事不存在'}); return; }
            let body = await new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{r(JSON.parse(d))}catch(e){r({})}});});
            match.cancelled = true; match.cancelReason = body.reason||'赛事已取消'; match.cancelledAt = new Date().toISOString();
            await saveData(data);
            sendJSON(res, 200, { success:true });
            return;
        }

        // PUT /api/admin/matches/:id/restore
        const restoreRoute = pathname.match(/^\/api\/admin\/matches\/([^\/]+)\/restore$/);
        if (restoreRoute && method === 'PUT') {
            if (!checkAdmin(req)) { sendJSON(res,401,{error:'密码错误'}); return; }
            const match = data.matches.find(m=>m.id===restoreRoute[1]);
            if (!match) { sendJSON(res,404,{error:'赛事不存在'}); return; }
            match.cancelled = false; match.cancelReason = '';
            await saveData(data);
            sendJSON(res, 200, { success:true });
            return;
        }

        // DELETE /api/admin/matches/:id
        const deleteRoute = pathname.match(/^\/api\/admin\/matches\/([^\/]+)$/);
        if (deleteRoute && method === 'DELETE') {
            if (!checkAdmin(req)) { sendJSON(res,401,{error:'密码错误'}); return; }
            data.matches = data.matches.filter(m=>m.id!==deleteRoute[1]);
            await saveData(data);
            sendJSON(res, 200, { success:true });
            return;
        }

        // POST /api/admin/matches/:id/upload
        const uploadRoute = pathname.match(/^\/api\/admin\/matches\/([^\/]+)\/upload$/);
        if (uploadRoute && method === 'POST') {
            if (!checkAdmin(req)) { sendJSON(res,401,{error:'密码错误'}); return; }
            const match = data.matches.find(m=>m.id===uploadRoute[1]);
            if (!match) { sendJSON(res,404,{error:'赛事不存在'}); return; }
            const parsed = await parseMultipart(req);
            if (parsed.files.length===0) { sendJSON(res,400,{error:'没有上传文件'}); return; }
            if (!match.documents) match.documents = [];
            const category = parsed.fields.category || 'other';
            const uploaded = parsed.files.map(f=>{
                const doc = { id:generateId(), name:f.originalName, url:'/uploads/'+f.savedName, size:f.size, type:f.mimetype, category, uploadTime:new Date().toISOString() };
                match.documents.push(doc);
                return doc;
            });
            await saveData(data);
            sendJSON(res, 200, { success:true, files:uploaded });
            return;
        }

        // DELETE /api/admin/matches/:id/documents/:docId
        const deleteDocRoute = pathname.match(/^\/api\/admin\/matches\/([^\/]+)\/documents\/([^\/]+)$/);
        if (deleteDocRoute && method === 'DELETE') {
            if (!checkAdmin(req)) { sendJSON(res,401,{error:'密码错误'}); return; }
            const match = data.matches.find(m=>m.id===deleteDocRoute[1]);
            if (!match) { sendJSON(res,404,{error:'赛事不存在'}); return; }
            const idx = (match.documents||[]).findIndex(d=>d.id===deleteDocRoute[2]);
            if (idx>=0) {
                const doc = match.documents[idx];
                const fp = path.join(UPLOAD_DIR, path.basename(doc.url));
                if (fs.existsSync(fp)) fs.unlinkSync(fp);
                match.documents.splice(idx,1);
            }
            await saveData(data);
            sendJSON(res, 200, { success:true });
            return;
        }

        // PUT /api/admin/matches/:id/rounds
        const roundsRoute = pathname.match(/^\/api\/admin\/matches\/([^\/]+)\/rounds$/);
        if (roundsRoute && method === 'PUT') {
            if (!checkAdmin(req)) { sendJSON(res,401,{error:'密码错误'}); return; }
            const match = data.matches.find(m=>m.id===roundsRoute[1]);
            if (!match) { sendJSON(res,404,{error:'赛事不存在'}); return; }
            let body = await new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{r(JSON.parse(d))}catch(e){r({})}});});
            if (typeof body.rounds==='string') try{body.rounds=JSON.parse(body.rounds);}catch(e){}
            match.rounds = body.rounds || match.rounds;
            await saveData(data);
            sendJSON(res, 200, { success:true });
            return;
        }

        // PUT /api/admin/matches/:id/champion
        const champRoute = pathname.match(/^\/api\/admin\/matches\/([^\/]+)\/champion$/);
        if (champRoute && method === 'PUT') {
            if (!checkAdmin(req)) { sendJSON(res,401,{error:'密码错误'}); return; }
            const match = data.matches.find(m=>m.id===champRoute[1]);
            if (!match) { sendJSON(res,404,{error:'赛事不存在'}); return; }
            let body = await new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{r(JSON.parse(d))}catch(e){r({})}});});
            match.champion = body.champion || '';
            await saveData(data);
            sendJSON(res, 200, { success:true });
            return;
        }

        // DELETE /api/admin/players/:id
        const delPlayerRoute = pathname.match(/^\/api\/admin\/players\/([^\/]+)$/);
        if (delPlayerRoute && method === 'DELETE') {
            if (!checkAdmin(req)) { sendJSON(res,401,{error:'密码错误'}); return; }
            let found = false;
            for (const match of data.matches) {
                if (match.registeredPlayers) {
                    const idx = match.registeredPlayers.findIndex(p=>p.id===delPlayerRoute[1]);
                    if (idx>=0) { match.registeredPlayers.splice(idx,1); match.players=match.registeredPlayers.length; found=true; break; }
                }
            }
            await saveData(data);
            sendJSON(res, 200, { success:found });
            return;
        }

        sendJSON(res, 404, { error: '接口不存在' });
    } catch (err) {
        console.error('服务器错误:', err);
        sendJSON(res, 500, { error: '服务器内部错误' });
    }
}

const server = http.createServer(handleRequest);
server.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ 服务已启动，端口 ${PORT}`);
    console.log(`📄 数据文件: ${DATA_FILE}`);
    console.log(`📁 上传目录: ${UPLOAD_DIR}`);
    console.log(`🌐 前端目录: ${PUBLIC_DIR}`);
    console.log(`🔑 管理员密码: ${ADMIN_PASSWORD}`);
});