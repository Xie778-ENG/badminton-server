// 自动判断：本地开发用localhost，部署后用同域名
var BASE;
if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    BASE = 'http://localhost:3000/api';
} else {
    // 部署后，前端和后端在同一个 Railway 项目里，用相对路径
    BASE = '/api';
}

function request(url, options) {
    options = options || {};
    return new Promise(function(resolve, reject) {
        uni.request({
            url: BASE + url,
            method: options.method || 'GET',
            data: options.data || {},
            header: options.header || {},
            success: function(res) { resolve(res.data); },
            fail: function(err) { reject(err); }
        });
    });
}

export function getMatches() {
    return request('/matches');
}

export function getMatchDetail(id) {
    return request('/matches/' + id);
}

export function signup(matchId, playerInfo) {
    return request('/matches/' + matchId + '/signup', {
        method: 'POST', data: playerInfo
    });
}

export function updateRounds(matchId, rounds, password) {
    return request('/admin/matches/' + matchId + '/rounds', {
        method: 'PUT',
        data: { rounds: rounds },
        header: { 'x-admin-password': password }
    });
}

export function setChampion(matchId, champion, password) {
    return request('/admin/matches/' + matchId + '/champion', {
        method: 'PUT',
        data: { champion: champion },
        header: { 'x-admin-password': password }
    });
}