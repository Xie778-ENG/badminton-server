var BASE = 'http://localhost:3000/api';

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