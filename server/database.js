const SUPABASE_URL = process.env.SUPABASE_URL || 'https://itkngiqaoflepypyghkf.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml0a25naXFhb2ZsZXB5cHlnaGtmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcwMzY2MTgsImV4cCI6MjEwMjYxMjYxOH0.p0MGmDLkYNP_vjrhoFlJpyhpv6RlDoBcgI0L_vmD7c4';

const headers = {
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
};

async function request(url, options = {}) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1${url}`, {
        ...options,
        headers: { ...headers, ...(options.headers || {}) }
    });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(`Supabase error ${res.status}: ${text}`);
    }
    // DELETE 可能返回 204 No Content
    if (res.status === 204) return null;
    return res.json();
}

// ==================== Matches ====================

async function getMatches() {
    return request('/matches?order=created_at.desc');
}

async function getMatchById(id) {
    const rows = await request(`/matches?id=eq.${id}&select=*`);
    return rows[0] || null;
}

async function createMatch(match) {
    const rows = await request('/matches', {
        method: 'POST',
        body: JSON.stringify(match)
    });
    return rows[0];
}

async function updateMatch(id, updates) {
    const rows = await request(`/matches?id=eq.${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates)
    });
    return rows[0];
}

async function deleteMatch(id) {
    await request(`/matches?id=eq.${id}`, { method: 'DELETE' });
}

// ==================== Players ====================

async function getPlayersByMatch(matchId) {
    return request(`/players?match_id=eq.${matchId}&order=created_at.asc`);
}

async function addPlayer(player) {
    const rows = await request('/players', {
        method: 'POST',
        body: JSON.stringify(player)
    });
    return rows[0];
}

async function deletePlayer(id) {
    await request(`/players?id=eq.${id}`, { method: 'DELETE' });
}

// ==================== 兼容旧接口格式 ====================

async function readData() {
    const matches = await getMatches();
    const allPlayers = [];
    for (const m of matches) {
        const players = await getPlayersByMatch(m.id);
        allPlayers.push(...players);
    }
    return { matches, players: allPlayers };
}

async function writeData(data) {
    // 这个函数保留兼容，但新代码应该直接用上面的 CRUD 函数
    // Supabase 不支持整体覆盖写入，需要逐条操作
    console.warn('writeData() 已废弃，请使用具体 CRUD 函数');
}

module.exports = {
    getMatches,
    getMatchById,
    createMatch,
    updateMatch,
    deleteMatch,
    getPlayersByMatch,
    addPlayer,
    deletePlayer,
    readData,
    writeData
};