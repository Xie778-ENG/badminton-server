var BASE_URL = 'https://badminton-server-production-146f.up.railway.app/api';

export function getMatches() {
  return fetch(BASE_URL + '/matches').then(r => r.json());
}

export function getMatchDetail(id) {
  return fetch(BASE_URL + '/matches/' + id).then(r => r.json());
}

export function submitSingle(data) {
  const formData = new FormData();
  formData.append('matchId', data.matchId);
  formData.append('name', data.name);
  formData.append('grade', data.grade);
  formData.append('className', data.className);
  formData.append('age', data.age);
  if (data.studentCardFile) {
    formData.append('studentCard', data.studentCardFile);
  }
  return fetch(BASE_URL + '/players/single', { method: 'POST', body: formData }).then(r => r.json());
}

export function submitTeam(data) {
  const formData = new FormData();
  formData.append('matchId', data.matchId);
  formData.append('teamName', data.teamName);
  for (let i = 0; i < 4; i++) {
    formData.append('names', data.players[i].name);
    formData.append('grades', data.players[i].grade);
    formData.append('classNames', data.players[i].className);
    formData.append('ages', data.players[i].age);
    if (data.players[i].studentCardFile) {
      formData.append('studentCards', data.players[i].studentCardFile);
    }
  }
  return fetch(BASE_URL + '/players/team', { method: 'POST', body: formData }).then(r => r.json());
}

// 管理员接口
export function updateRounds(matchId, rounds, password) {
  return fetch(BASE_URL + '/admin/matches/' + matchId + '/rounds', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
    body: JSON.stringify({ rounds })
  }).then(r => r.json());
}

export function setChampion(matchId, champion, password) {
  return fetch(BASE_URL + '/admin/matches/' + matchId + '/champion', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
    body: JSON.stringify({ champion })
  }).then(r => r.json());
}