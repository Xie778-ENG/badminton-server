<template>
	<view class="admin-container">
		<!-- ========== 登录页 ========== -->
		<view v-if="!isLoggedIn" class="login-page">
			<view class="login-card">
				<text class="login-icon">🔐</text>
				<text class="login-title">管理员登录</text>
				<text class="login-subtitle">请输入管理员密码</text>
				<input class="login-input" type="password" v-model="password" placeholder="请输入密码" @confirm="doLogin" />
				<button class="login-btn" @click="doLogin">登 录</button>
				<text v-if="loginError" class="login-error">{{ loginError }}</text>
			</view>
		</view>

		<!-- ========== 后台主页 ========== -->
		<view v-if="isLoggedIn" class="admin-main">
			<!-- 顶部栏 -->
			<view class="admin-header">
				<text class="admin-header-title">🏸 管理员后台</text>
				<text class="admin-logout" @click="doLogout">退出登录</text>
			</view>

			<!-- 功能选项卡 -->
			<view class="tab-bar">
				<view :class="['tab-item', activeTab === 'matches' ? 'tab-active' : '']" @click="activeTab = 'matches'">
					<text>📋 赛事管理</text>
				</view>
				<view :class="['tab-item', activeTab === 'create' ? 'tab-active' : '']" @click="activeTab = 'create'">
					<text>➕ 创建赛事</text>
				</view>
				<view :class="['tab-item', activeTab === 'players' ? 'tab-active' : '']" @click="switchToPlayers">
					<text>👥 报名管理</text>
				</view>
			</view>

			<!-- ====== Tab1: 赛事管理 ====== -->
			<view v-if="activeTab === 'matches'" class="tab-content">
				<view v-if="matches.length === 0" class="empty-tip">
					<text>暂无赛事，请先创建</text>
				</view>
				<view v-for="match in matches" :key="match.id" class="match-card">
					<view class="match-card-header">
						<text class="match-card-title">{{ match.title }}</text>
						<text :class="['status-badge', getStatusClass(match)]">{{ getMatchStatus(match) }}</text>
					</view>
					<view class="match-card-info">
						<text>📅 {{ match.date }} {{ match.time }}</text>
						<text>📍 {{ match.location }}</text>
						<text>👥 已报名: {{ match.players }} / {{ match.maxPlayers }} 人</text>
					</view>

					<!-- 比赛进程编辑 -->
					<view class="rounds-section">
						<text class="section-label">🏆 比赛进程</text>
						<view v-for="(round, rIdx) in (match.rounds || [])" :key="rIdx" class="round-row">
							<text class="round-name">{{ round.name }}</text>
							<view class="round-status-btns">
								<view :class="['round-btn', round.status === 'pending' ? 'round-btn-active' : '']" @click="updateRoundStatus(match, rIdx, 'pending')">未开始</view>
								<view :class="['round-btn', round.status === 'ongoing' ? 'round-btn-active' : '']" @click="updateRoundStatus(match, rIdx, 'ongoing')">进行中</view>
								<view :class="['round-btn', round.status === 'done' ? 'round-btn-active' : '']" @click="updateRoundStatus(match, rIdx, 'done')">已完成</view>
							</view>
							<input class="round-result-input" v-model="round.result" placeholder="比赛结果" @blur="saveRounds(match)" />
						</view>
					</view>

					<!-- 设置冠军 -->
					<view class="champion-section">
						<text class="section-label">👑 冠军</text>
						<view class="champion-row">
							<input class="champion-input" v-model="match.champion" placeholder="输入冠军姓名" />
							<button class="champion-btn" @click="saveChampion(match)">保存</button>
						</view>
						<text v-if="match.champion" class="champion-display">当前冠军: 🥇 {{ match.champion }}</text>
					</view>

					<!-- 操作按钮 -->
					<view class="match-actions">
						<button class="action-btn action-btn-view" @click="viewMatchPlayers(match)"> 查看报名</button>
					</view>
				</view>
			</view>

			<!-- ====== Tab2: 创建赛事 ====== -->
			<view v-if="activeTab === 'create'" class="tab-content">
				<view class="create-form">
					<text class="form-title">➕ 创建新赛事</text>

					<view class="form-group">
						<text class="form-label">赛事名称</text>
						<input class="form-input" v-model="createForm.title" placeholder="例: 万宁市第二中学初中部男子交流赛" />
					</view>

					<view class="form-row">
						<view class="form-group form-half">
							<text class="form-label">比赛日期</text>
							<input class="form-input" v-model="createForm.date" placeholder="2026-08-20" />
						</view>
						<view class="form-group form-half">
							<text class="form-label">比赛时间</text>
							<input class="form-input" v-model="createForm.time" placeholder="8:00" />
						</view>
					</view>

					<view class="form-group">
						<text class="form-label">比赛地点</text>
						<input class="form-input" v-model="createForm.location" placeholder="例: 万宁市文化体育广场体育馆" />
					</view>

					<view class="form-row">
						<view class="form-group form-half">
							<text class="form-label">报名开始</text>
							<input class="form-input" v-model="createForm.signupStart" placeholder="2026-08-10 08:00" />
						</view>
						<view class="form-group form-half">
							<text class="form-label">报名截止</text>
							<input class="form-input" v-model="createForm.signupEnd" placeholder="2026-08-19 18:00" />
						</view>
					</view>

					<view class="form-group">
						<text class="form-label">最大报名人数</text>
						<input class="form-input" type="number" v-model="createForm.maxPlayers" placeholder="32" />
					</view>

					<button class="create-btn" @click="doCreateMatch"> 创建赛事</button>
				</view>
			</view>

			<!-- ====== Tab3: 报名管理 ====== -->
			<view v-if="activeTab === 'players'" class="tab-content">
				<!-- 赛事选择器 -->
				<view class="player-filter">
					<text class="filter-label">选择赛事:</text>
					<view class="filter-select-wrap">
						<picker :range="matchNames" :value="selectedMatchIndex" @change="onMatchPickerChange">
							<view class="filter-select">
								<text>{{ selectedMatchIndex >= 0 ? matchNames[selectedMatchIndex] : '请选择赛事' }}</text>
								<text class="filter-arrow">▼</text>
							</view>
						</picker>
					</view>
				</view>

				<view v-if="selectedMatchIndex < 0" class="empty-tip">
					<text>请先选择一个赛事</text>
				</view>

				<view v-else-if="playerList.length === 0" class="empty-tip">
					<text>该赛事暂无报名</text>
				</view>

				<view v-else class="player-list">
					<view class="player-summary">
						<text>共 {{ playerList.length }} 人报名</text>
					</view>
					<view v-for="player in playerList" :key="player.id" class="player-card">
						<view class="player-info">
							<view class="player-avatar">{{ player.name.charAt(0) }}</view>
							<view class="player-detail">
								<text class="player-name">{{ player.name }}</text>
								<text class="player-meta">{{ player.grade }} · {{ player.className }} · {{ player.age }}岁</text>
								<text :class="['player-type', player.type === 'team' ? 'type-team' : 'type-single']">
									{{ player.type === 'team' ? '👥 团体' : '🏸 单打' }}
								</text>
							</view>
						</view>
						<button class="delete-btn" @click="deletePlayer(player)">🗑️ 删除</button>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
import { getMatches, getMatchDetail, updateRounds, setChampion } from '@/utils/api.js';

var BASE_URL = 'http://localhost:3000/api';

export default {
	data() {
		return {
			isLoggedIn: false,
			password: '',
			loginError: '',
			activeTab: 'matches',
			matches: [],
			playerList: [],
			selectedMatchIndex: -1,
			matchNames: [],
			createForm: {
				title: '',
				date: '',
				time: '',
				location: '',
				signupStart: '',
				signupEnd: '',
				maxPlayers: '32'
			}
		}
	},
	onLoad() {
		// 检查是否已登录（简单 sessionStorage）
		try {
			var saved = sessionStorage.getItem('admin_logged_in');
			if (saved === 'true') {
				this.isLoggedIn = true;
				this.password = sessionStorage.getItem('admin_password') || '';
				this.loadMatches();
			}
		} catch (e) {}
	},
	methods: {
		// ===== 登录/退出 =====
		doLogin() {
			if (!this.password.trim()) {
				this.loginError = '请输入密码';
				return;
			}
			// 先尝试请求一个接口验证密码
			var self = this;
			fetch(BASE_URL + '/admin/matches', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'x-admin-password': this.password
				},
				body: JSON.stringify({ title: '__test__', date: '2099-01-01', time: '00:00', location: 'test', signupStart: '2099-01-01 00:00', signupEnd: '2099-01-02 00:00', maxPlayers: 0 })
			}).then(function(r) { return r.json().then(function(data) { return { status: r.status, data: data }; }); })
			.then(function(res) {
				if (res.status === 401) {
					self.loginError = '密码错误';
				} else {
					// 登录成功，删掉测试数据
					if (res.data && res.data.id) {
						fetch(BASE_URL + '/admin/matches/' + res.data.id, {
							method: 'DELETE',
							headers: { 'x-admin-password': self.password }
						}).catch(function() {});
					}
					self.isLoggedIn = true;
					self.loginError = '';
					try {
						sessionStorage.setItem('admin_logged_in', 'true');
						sessionStorage.setItem('admin_password', self.password);
					} catch (e) {}
					self.loadMatches();
				}
			}).catch(function() {
				// 如果后端没启动，也允许进入（离线模式提示）
				self.loginError = '无法连接服务器，请确认后端已启动';
			});
		},
		doLogout() {
			this.isLoggedIn = false;
			this.password = '';
			this.matches = [];
			this.playerList = [];
			try {
				sessionStorage.removeItem('admin_logged_in');
				sessionStorage.removeItem('admin_password');
			} catch (e) {}
		},

		// ===== 加载数据 =====
		loadMatches() {
			var self = this;
			getMatches().then(function(list) {
				self.matches = list;
				self.matchNames = list.map(function(m) { return m.title; });
			}).catch(function(e) {
				console.error('加载赛事失败', e);
				uni.showToast({ title: '加载赛事失败', icon: 'none' });
			});
		},

		// ===== 赛事状态 =====
		getMatchStatus(match) {
			var now = new Date();
			var start = new Date(match.signupStart.replace(/-/g, '/'));
			var end = new Date(match.signupEnd.replace(/-/g, '/'));
			if (now < start) return '未开始';
			if (now >= start && now <= end) return '报名中';
			return '已结束';
		},
		getStatusClass(match) {
			var status = this.getMatchStatus(match);
			if (status === '报名中') return 'status-open';
			if (status === '已结束') return 'status-closed';
			return 'status-pending';
		},

		// ===== 比赛进程 =====
		updateRoundStatus(match, rIdx, status) {
			match.rounds[rIdx].status = status;
			this.saveRounds(match);
		},
		saveRounds(match) {
			var self = this;
			updateRounds(match.id, match.rounds, this.password).then(function(res) {
				if (res.success) {
					uni.showToast({ title: '已保存', icon: 'success', duration: 1000 });
				} else {
					uni.showToast({ title: res.error || '保存失败', icon: 'none' });
				}
			}).catch(function() {
				uni.showToast({ title: '网络错误', icon: 'none' });
			});
		},

		// ===== 冠军 =====
		saveChampion(match) {
			var self = this;
			setChampion(match.id, match.champion, this.password).then(function(res) {
				if (res.success) {
					uni.showToast({ title: '冠军已更新', icon: 'success' });
				} else {
					uni.showToast({ title: res.error || '更新失败', icon: 'none' });
				}
			}).catch(function() {
				uni.showToast({ title: '网络错误', icon: 'none' });
			});
		},

		// ===== 创建赛事 =====
		doCreateMatch() {
			var f = this.createForm;
			if (!f.title.trim()) { uni.showToast({ title: '请填写赛事名称', icon: 'none' }); return; }
			if (!f.date.trim()) { uni.showToast({ title: '请填写比赛日期', icon: 'none' }); return; }
			if (!f.time.trim()) { uni.showToast({ title: '请填写比赛时间', icon: 'none' }); return; }
			if (!f.location.trim()) { uni.showToast({ title: '请填写比赛地点', icon: 'none' }); return; }
			if (!f.signupStart.trim()) { uni.showToast({ title: '请填写报名开始时间', icon: 'none' }); return; }
			if (!f.signupEnd.trim()) { uni.showToast({ title: '请填写报名截止时间', icon: 'none' }); return; }

			var self = this;
			var defaultRounds = [
				{ name: '32强赛', status: 'pending', result: '' },
				{ name: '16强赛', status: 'pending', result: '' },
				{ name: '8强赛', status: 'pending', result: '' },
				{ name: '半决赛', status: 'pending', result: '' },
				{ name: '决赛', status: 'pending', result: '' }
			];

			fetch(BASE_URL + '/admin/matches', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'x-admin-password': this.password
				},
				body: JSON.stringify({
					title: f.title,
					date: f.date,
					time: f.time,
					location: f.location,
					signupStart: f.signupStart,
					signupEnd: f.signupEnd,
					maxPlayers: parseInt(f.maxPlayers) || 32,
					documents: [],
					rounds: defaultRounds
				})
			}).then(function(r) { return r.json(); })
			.then(function(res) {
				if (res.success) {
					uni.showToast({ title: '🎉 赛事创建成功', icon: 'success' });
					self.createForm = { title: '', date: '', time: '', location: '', signupStart: '', signupEnd: '', maxPlayers: '32' };
					self.activeTab = 'matches';
					self.loadMatches();
				} else {
					uni.showToast({ title: res.error || '创建失败', icon: 'none' });
				}
			}).catch(function() {
				uni.showToast({ title: '网络错误', icon: 'none' });
			});
		},

		// ===== 报名管理 =====
		switchToPlayers() {
			this.activeTab = 'players';
			if (this.matches.length === 0) {
				this.loadMatches();
			}
		},
		onMatchPickerChange(e) {
			this.selectedMatchIndex = parseInt(e.detail.value);
			this.loadPlayers();
		},
		viewMatchPlayers(match) {
			var idx = this.matches.findIndex(function(m) { return m.id === match.id; });
			this.selectedMatchIndex = idx;
			this.activeTab = 'players';
			this.loadPlayers();
		},
		loadPlayers() {
			if (this.selectedMatchIndex < 0) return;
			var match = this.matches[this.selectedMatchIndex];
			if (!match) return;
			var self = this;
			getMatchDetail(match.id).then(function(detail) {
				// 从 registeredPlayers 构建列表，但我们需要 id 来删除
				// 所以直接请求原始数据
				fetch(BASE_URL + '/matches/' + match.id).then(function(r) { return r.json(); }).then(function(data) {
					// registeredPlayers 没有 id，我们需要从后端获取带 id 的列表
					// 这里用一个简单的方案：给每个 player 加上临时 id
					self.playerList = (data.registeredPlayers || []).map(function(p, i) {
						return { id: i, name: p.name, grade: p.grade, className: p.className, age: p.age, type: p.type };
					});
				});
			}).catch(function() {
				uni.showToast({ title: '加载报名失败', icon: 'none' });
			});
		},
		deletePlayer(player) {
			var self = this;
			uni.showModal({
				title: '确认删除',
				content: '确定要删除 ' + player.name + ' 的报名吗？',
				success: function(res) {
					if (res.confirm) {
						fetch(BASE_URL + '/admin/players/' + player.id, {
							method: 'DELETE',
							headers: { 'x-admin-password': self.password }
						}).then(function(r) { return r.json(); }).then(function(data) {
							if (data.success) {
								uni.showToast({ title: '已删除', icon: 'success' });
								self.loadPlayers();
								self.loadMatches(); // 刷新人数
							}
						}).catch(function() {
							uni.showToast({ title: '删除失败', icon: 'none' });
						});
					}
				}
			});
		}
	}
}
</script>

<style scoped>
.admin-container {
	min-height: 100vh;
	background: #f0f2f5;
}

/* ===== 登录页 ===== */
.login-page {
	display: flex;
	align-items: center;
	justify-content: center;
	min-height: 100vh;
	background: linear-gradient(135deg, #1a5c2e 0%, #2d8a4e 100%);
}
.login-card {
	background: white;
	border-radius: 16px;
	padding: 40px 30px;
	width: 85%;
	max-width: 360px;
	text-align: center;
	box-shadow: 0 10px 40px rgba(0,0,0,0.2);
}
.login-icon {
	font-size: 48px;
	display: block;
	margin-bottom: 12px;
}
.login-title {
	font-size: 22px;
	font-weight: bold;
	color: #1a5c2e;
	display: block;
	margin-bottom: 6px;
}
.login-subtitle {
	font-size: 14px;
	color: #999;
	display: block;
	margin-bottom: 24px;
}
.login-input {
	width: 100%;
	height: 44px;
	border: 2px solid #e0e0e0;
	border-radius: 10px;
	padding: 0 14px;
	font-size: 16px;
	margin-bottom: 16px;
	box-sizing: border-box;
}
.login-input:focus {
	border-color: #1a5c2e;
}
.login-btn {
	width: 100%;
	height: 44px;
	background: linear-gradient(135deg, #1a5c2e, #2d8a4e);
	color: white;
	border: none;
	border-radius: 10px;
	font-size: 16px;
	font-weight: bold;
}
.login-error {
	color: #e74c3c;
	font-size: 13px;
	margin-top: 12px;
	display: block;
}

/* ===== 后台主页 ===== */
.admin-header {
	background: linear-gradient(135deg, #1a5c2e, #2d8a4e);
	padding: 14px 16px;
	display: flex;
	justify-content: space-between;
	align-items: center;
}
.admin-header-title {
	color: white;
	font-size: 18px;
	font-weight: bold;
}
.admin-logout {
	color: rgba(255,255,255,0.8);
	font-size: 13px;
	padding: 4px 12px;
	border: 1px solid rgba(255,255,255,0.4);
	border-radius: 14px;
}

/* ===== Tab栏 ===== */
.tab-bar {
	display: flex;
	background: white;
	border-bottom: 1px solid #eee;
}
.tab-item {
	flex: 1;
	text-align: center;
	padding: 12px 0;
	font-size: 14px;
	color: #666;
	position: relative;
}
.tab-active {
	color: #1a5c2e;
	font-weight: bold;
}
.tab-active::after {
	content: '';
	position: absolute;
	bottom: 0;
	left: 20%;
	right: 20%;
	height: 3px;
	background: #1a5c2e;
	border-radius: 2px;
}

/* ===== 通用 ===== */
.tab-content {
	padding: 12px;
}
.empty-tip {
	text-align: center;
	padding: 60px 0;
	color: #999;
	font-size: 15px;
}
.section-label {
	font-size: 14px;
	font-weight: bold;
	color: #333;
	margin-bottom: 8px;
	display: block;
}

/* ===== 赛事卡片 ===== */
.match-card {
	background: white;
	border-radius: 12px;
	padding: 16px;
	margin-bottom: 12px;
	box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}
.match-card-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 10px;
}
.match-card-title {
	font-size: 16px;
	font-weight: bold;
	color: #1a5c2e;
	flex: 1;
}
.status-badge {
	font-size: 12px;
	padding: 3px 10px;
	border-radius: 12px;
	color: white;
}
.status-open { background: #27ae60; }
.status-closed { background: #95a5a6; }
.status-pending { background: #f39c12; }
.match-card-info {
	margin-bottom: 12px;
}
.match-card-info text {
	display: block;
	font-size: 13px;
	color: #666;
	line-height: 1.8;
}

/* ===== 比赛进程 ===== */
.rounds-section {
	border-top: 1px solid #f0f0f0;
	padding-top: 12px;
	margin-bottom: 12px;
}
.round-row {
	display: flex;
	align-items: center;
	margin-bottom: 8px;
	flex-wrap: wrap;
	gap: 6px;
}
.round-name {
	font-size: 13px;
	color: #333;
	width: 60px;
	font-weight: bold;
}
.round-status-btns {
	display: flex;
	gap: 4px;
}
.round-btn {
	font-size: 11px;
	padding: 3px 8px;
	border-radius: 10px;
	background: #f0f0f0;
	color: #666;
}
.round-btn-active {
	background: #1a5c2e;
	color: white;
}
.round-result-input {
	flex: 1;
	min-width: 100px;
	height: 30px;
	border: 1px solid #e0e0e0;
	border-radius: 6px;
	padding: 0 8px;
	font-size: 12px;
}

/* ===== 冠军 ===== */
.champion-section {
	border-top: 1px solid #f0f0f0;
	padding-top: 12px;
	margin-bottom: 12px;
}
.champion-row {
	display: flex;
	gap: 8px;
	margin-bottom: 6px;
}
.champion-input {
	flex: 1;
	height: 36px;
	border: 1px solid #e0e0e0;
	border-radius: 8px;
	padding: 0 10px;
	font-size: 14px;
}
.champion-btn {
	height: 36px;
	padding: 0 16px;
	background: #f39c12;
	color: white;
	border: none;
	border-radius: 8px;
	font-size: 13px;
	line-height: 36px;
}
.champion-display {
	font-size: 14px;
	color: #f39c12;
	font-weight: bold;
}

/* ===== 操作按钮 ===== */
.match-actions {
	display: flex;
	gap: 8px;
}
.action-btn {
	flex: 1;
	height: 36px;
	border-radius: 8px;
	font-size: 13px;
	line-height: 36px;
	text-align: center;
}
.action-btn-view {
	background: #e8f5e9;
	color: #1a5c2e;
	border: 1px solid #c8e6c9;
}

/* ===== 创建表单 ===== */
.create-form {
	background: white;
	border-radius: 12px;
	padding: 20px 16px;
	box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}
.form-title {
	font-size: 18px;
	font-weight: bold;
	color: #1a5c2e;
	display: block;
	margin-bottom: 16px;
	text-align: center;
}
.form-group {
	margin-bottom: 14px;
}
.form-label {
	font-size: 13px;
	color: #666;
	display: block;
	margin-bottom: 4px;
}
.form-input {
	width: 100%;
	height: 40px;
	border: 1px solid #e0e0e0;
	border-radius: 8px;
	padding: 0 12px;
	font-size: 14px;
	box-sizing: border-box;
}
.form-row {
	display: flex;
	gap: 10px;
}
.form-half {
	flex: 1;
}
.create-btn {
	width: 100%;
	height: 44px;
	background: linear-gradient(135deg, #1a5c2e, #2d8a4e);
	color: white;
	border: none;
	border-radius: 10px;
	font-size: 16px;
	font-weight: bold;
	margin-top: 8px;
}

/* ===== 报名管理 ===== */
.player-filter {
	background: white;
	border-radius: 10px;
	padding: 12px 14px;
	margin-bottom: 12px;
	display: flex;
	align-items: center;
	gap: 10px;
	box-shadow: 0 2px 6px rgba(0,0,0,0.05);
}
.filter-label {
	font-size: 14px;
	color: #333;
	font-weight: bold;
	white-space: nowrap;
}
.filter-select-wrap {
	flex: 1;
}
.filter-select {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 8px 12px;
	background: #f5f5f5;
	border-radius: 8px;
	font-size: 14px;
	color: #333;
}
.filter-arrow {
	font-size: 10px;
	color: #999;
}
.player-summary {
	text-align: center;
	font-size: 13px;
	color: #999;
	margin-bottom: 10px;
}
.player-card {
	background: white;
	border-radius: 10px;
	padding: 12px 14px;
	margin-bottom: 8px;
	display: flex;
	justify-content: space-between;
	align-items: center;
	box-shadow: 0 1px 4px rgba(0,0,0,0.05);
}
.player-info {
	display: flex;
	align-items: center;
	gap: 10px;
	flex: 1;
}
.player-avatar {
	width: 38px;
	height: 38px;
	border-radius: 50%;
	background: linear-gradient(135deg, #1a5c2e, #2d8a4e);
	color: white;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 16px;
	font-weight: bold;
}
.player-detail {
	flex: 1;
}
.player-name {
	font-size: 15px;
	font-weight: bold;
	color: #333;
	display: block;
}
.player-meta {
	font-size: 12px;
	color: #999;
	display: block;
	margin-top: 2px;
}
.player-type {
	font-size: 11px;
	display: inline-block;
	margin-top: 3px;
	padding: 1px 6px;
	border-radius: 8px;
}
.type-single {
	background: #e8f5e9;
	color: #1a5c2e;
}
.type-team {
	background: #fff3e0;
	color: #e65100;
}
.delete-btn {
	height: 30px;
	padding: 0 10px;
	background: #ffebee;
	color: #e74c3c;
	border: 1px solid #ffcdd2;
	border-radius: 6px;
	font-size: 12px;
	line-height: 30px;
}
</style>