<template>
	<view class="container">

		<!-- ========== 正常首页 ========== -->
		<view v-if="!showAdmin">
			<view class="banner">
				<text class="banner-title">🏸 羽毛球交流赛</text>
				<text class="banner-subtitle">以球会友，谁与争锋</text>
			</view>

			<view class="section">
				<text class="section-title">📋 近期赛事</text>
				<view v-if="matches.length === 0" class="empty-tip"><text>暂无赛事</text></view>
				<view v-for="match in matches" :key="match.id" class="match-card" @click="goDetail(match)">
					<view class="match-header">
						<text class="match-title">{{ match.title }}</text>
						<text :class="['status-tag', getStatusClass(match)]">{{ getMatchStatus(match) }}</text>
					</view>
					<view class="match-info">
						<text>📅 {{ match.date }} {{ match.time }}</text>
						<text>📍 {{ match.location }}</text>
						<text>👥 {{ match.players || 0 }} / {{ match.maxPlayers }} 人</text>
					</view>
					<!-- 已取消标记 -->
					<view v-if="match.cancelled" class="cancelled-bar">
						<text>⚠️ 该赛事已取消{{ match.cancelReason ? '：' + match.cancelReason : '' }}</text>
					</view>
					<!-- 冠军 -->
					<view v-if="match.champion && !match.cancelled" class="champion-bar">
						<text>🏆 冠军: {{ match.champion }}</text>
					</view>
					<!-- 附件数量提示 -->
					<view v-if="match.documents && match.documents.length > 0" class="docs-hint">
						<text>📎 {{ match.documents.length }} 个附件</text>
					</view>
				</view>
			</view>

			<view class="admin-float-btn" @click="showAdmin = true">
				<text>⚙️ 管理</text>
			</view>
		</view>

		<!-- ========== 管理员面板 ========== -->
		<view v-if="showAdmin" class="admin-panel">

			<!-- 登录 -->
			<view v-if="!adminLoggedIn" class="admin-login">
				<view class="admin-login-card">
					<text class="admin-login-icon">🔐</text>
					<text class="admin-login-title">管理员登录</text>
					<input class="admin-login-input" type="password" v-model="adminPassword" placeholder="请输入管理员密码" @confirm="doAdminLogin" />
					<button class="admin-login-btn" @click="doAdminLogin">登 录</button>
					<text v-if="adminLoginError" class="admin-login-error">{{ adminLoginError }}</text>
					<text class="admin-back-link" @click="showAdmin = false">← 返回首页</text>
				</view>
			</view>

			<!-- 后台主体 -->
			<view v-if="adminLoggedIn" class="admin-main">
				<view class="admin-topbar">
					<text class="admin-topbar-title">🏸 管理员后台</text>
					<view class="admin-topbar-btns">
						<text class="admin-back-btn" @click="showAdmin = false">← 返回</text>
						<text class="admin-logout-btn" @click="doAdminLogout">退出</text>
					</view>
				</view>

				<!-- Tab -->
				<view class="admin-tabs">
					<view :class="['admin-tab', adminTab==='list'?'admin-tab-active':'']" @click="adminTab='list'">📋 赛事</view>
					<view :class="['admin-tab', adminTab==='create'?'admin-tab-active':'']" @click="adminTab='create'">➕ 创建</view>
					<view :class="['admin-tab', adminTab==='players'?'admin-tab-active':'']" @click="switchToPlayers">👥 报名</view>
					<view :class="['admin-tab', adminTab==='files'?'admin-tab-active':'']" @click="adminTab='files'">📎 文件</view>
				</view>

				<!-- Tab1: 赛事列表 -->
				<view v-if="adminTab==='list'" class="admin-content">
					<view v-if="matches.length===0" class="empty-tip"><text>暂无赛事</text></view>
					<view v-for="match in matches" :key="'a'+match.id" class="admin-match-card">
						<view class="admin-match-header">
							<text class="admin-match-title">{{ match.title }}</text>
							<text :class="['status-tag', match.cancelled?'st-cancelled':getStatusClass(match)]">{{ match.cancelled?'已取消':getMatchStatus(match) }}</text>
						</view>
						<text class="admin-match-meta">📅 {{ match.date }} {{ match.time }} | 📍 {{ match.location }}</text>
						<text class="admin-match-meta">👥 报名: {{ match.players||0 }} / {{ match.maxPlayers }}</text>
						<text v-if="match.cancelled" class="cancel-reason">⚠️ 取消原因: {{ match.cancelReason||'未填写' }}</text>

						<!-- 比赛轮次 -->
						<view class="admin-rounds" v-if="!match.cancelled">
							<text class="admin-label">🏆 比赛进程</text>
							<view v-for="(round,rIdx) in (match.rounds||[])" :key="rIdx" class="admin-round-row">
								<text class="admin-round-name">{{ round.name }}</text>
								<view class="admin-round-btns">
									<text :class="['rbtn',round.status==='pending'?'rbtn-on':'']" @click="setRoundStatus(match,rIdx,'pending')">未开始</text>
									<text :class="['rbtn',round.status==='ongoing'?'rbtn-on':'']" @click="setRoundStatus(match,rIdx,'ongoing')">进行中</text>
									<text :class="['rbtn',round.status==='done'?'rbtn-on':'']" @click="setRoundStatus(match,rIdx,'done')">已完成</text>
								</view>
								<input class="admin-round-input" v-model="round.result" placeholder="结果" @blur="saveRounds(match)" />
							</view>
						</view>

						<!-- 冠军 -->
						<view class="admin-champion" v-if="!match.cancelled">
							<text class="admin-label">👑 冠军</text>
							<view class="admin-champion-row">
								<input class="admin-champion-input" v-model="match.champion" placeholder="冠军姓名" />
								<button class="admin-champion-btn" @click="saveChampion(match)">保存</button>
							</view>
						</view>

						<!-- 操作按钮 -->
						<view class="admin-actions">
							<button class="admin-action-btn btn-players" @click="viewPlayersOfMatch(match)">👥 报名</button>
							<button class="admin-action-btn btn-files" @click="viewFilesOfMatch(match)">📎 文件({{ (match.documents||[]).length }})</button>
							<button v-if="!match.cancelled" class="admin-action-btn btn-cancel" @click="cancelMatch(match)">⚠️ 取消赛事</button>
							<button v-if="match.cancelled" class="admin-action-btn btn-restore" @click="restoreMatch(match)">✅ 恢复赛事</button>
							<button class="admin-action-btn btn-delete" @click="deleteMatch(match)">🗑️ 删除</button>
						</view>
					</view>
				</view>

				<!-- Tab2: 创建赛事 -->
				<view v-if="adminTab==='create'" class="admin-content">
					<view class="admin-form">
						<text class="admin-form-title">➕ 创建新赛事</text>
						<view class="form-item">
							<text class="form-label">赛事名称</text>
							<input class="form-input" v-model="createForm.title" placeholder="例: 万宁市第二中学男子交流赛" />
						</view>
						<view class="form-row">
							<view class="form-item form-half">
								<text class="form-label">日期</text>
								<input class="form-input" v-model="createForm.date" placeholder="2026-08-20" />
							</view>
							<view class="form-item form-half">
								<text class="form-label">时间</text>
								<input class="form-input" v-model="createForm.time" placeholder="8:00" />
							</view>
						</view>
						<view class="form-item">
							<text class="form-label">地点</text>
							<input class="form-input" v-model="createForm.location" placeholder="例: 万宁市文化体育广场" />
						</view>
						<view class="form-row">
							<view class="form-item form-half">
								<text class="form-label">报名开始</text>
								<input class="form-input" v-model="createForm.signupStart" placeholder="2026-08-10 08:00" />
							</view>
							<view class="form-item form-half">
								<text class="form-label">报名截止</text>
								<input class="form-input" v-model="createForm.signupEnd" placeholder="2026-08-19 18:00" />
							</view>
						</view>
						<view class="form-item">
							<text class="form-label">最大人数</text>
							<input class="form-input" type="number" v-model="createForm.maxPlayers" placeholder="32" />
						</view>
						<button class="admin-create-btn" @click="doCreateMatch">🎉 创建赛事</button>
					</view>
				</view>

				<!-- Tab3: 报名管理 -->
				<view v-if="adminTab==='players'" class="admin-content">
					<view class="admin-player-filter">
						<text class="filter-label">选择赛事:</text>
						<picker :range="matchNames" :value="selectedMatchIdx" @change="onMatchPick">
							<view class="filter-pick">
								<text>{{ selectedMatchIdx>=0?matchNames[selectedMatchIdx]:'请选择' }}</text>
								<text class="filter-arrow">▼</text>
							</view>
						</picker>
					</view>
					<view v-if="selectedMatchIdx<0" class="empty-tip"><text>请先选择赛事</text></view>
					<view v-else-if="playerList.length===0" class="empty-tip"><text>暂无报名</text></view>
					<view v-else>
						<text class="player-count">共 {{ playerList.length }} 人报名</text>
						<view v-for="p in playerList" :key="p.id" class="player-row">
							<view class="player-avatar">{{ p.name.charAt(0) }}</view>
							<view class="player-info">
								<text class="player-name">{{ p.name }}</text>
								<text class="player-meta">{{ p.grade }} · {{ p.className }} · {{ p.age }}岁 · {{ p.type==='team'?'团体':'单打' }}</text>
							</view>
							<text class="player-del" @click="deletePlayer(p)">🗑️</text>
						</view>
					</view>
				</view>

				<!-- Tab4: 文件管理 -->
				<view v-if="adminTab==='files'" class="admin-content">
					<view class="admin-player-filter">
						<text class="filter-label">选择赛事:</text>
						<picker :range="matchNames" :value="fileMatchIdx" @change="onFileMatchPick">
							<view class="filter-pick">
								<text>{{ fileMatchIdx>=0?matchNames[fileMatchIdx]:'请选择' }}</text>
								<text class="filter-arrow">▼</text>
							</view>
						</picker>
					</view>

					<view v-if="fileMatchIdx<0" class="empty-tip"><text>请先选择赛事</text></view>
					<view v-else>
						<!-- 上传区域 -->
						<view class="upload-section">
							<text class="admin-label">📤 上传文件</text>
							<view class="upload-category">
								<text class="form-label">文件分类</text>
								<view class="category-btns">
									<text :class="['cat-btn',uploadCategory==='poster'?'cat-on':'']" @click="uploadCategory='poster'">🖼️ 宣传海报</text>
									<text :class="['cat-btn',uploadCategory==='photo'?'cat-on':'']" @click="uploadCategory='photo'">📷 现场照片</text>
									<text :class="['cat-btn',uploadCategory==='document'?'cat-on':'']" @click="uploadCategory='document'">📄 文档</text>
									<text :class="['cat-btn',uploadCategory==='other'?'cat-on':'']" @click="uploadCategory='other'">📎 其他</text>
								</view>
							</view>
							<view class="upload-area" @click="chooseAndUpload">
								<text class="upload-icon">📁</text>
								<text class="upload-text">点击选择文件上传</text>
								<text class="upload-hint">支持 Word、Excel、PDF、图片等</text>
							</view>
							<view v-if="uploading" class="uploading-tip">
								<text> 上传中...</text>
							</view>
						</view>

						<!-- 已上传文件列表 -->
						<view class="files-section">
							<text class="admin-label">📋 已上传文件 ({{ currentDocs.length }})</text>

							<!-- 按分类显示 -->
							<view v-if="getPosterDocs.length>0" class="file-group">
								<text class="file-group-title">🖼️ 宣传海报</text>
								<view v-for="doc in getPosterDocs" :key="doc.id" class="file-item">
									<image v-if="isImage(doc)" :src="'https://badminton-server-production-146f.up.railway.app'+doc.url" class="file-thumb" mode="aspectFill" @click="previewImage(doc)" />
									<view v-else class="file-icon-box">
										<text class="file-icon">{{ getFileIcon(doc) }}</text>
									</view>
									<view class="file-detail">
										<text class="file-name">{{ doc.name }}</text>
										<text class="file-size">{{ formatSize(doc.size) }}</text>
									</view>
									<view class="file-actions">
										<text class="file-download" @click="downloadFile(doc)">📥</text>
										<text class="file-delete" @click="deleteDoc(doc)">🗑️</text>
									</view>
								</view>
							</view>

							<view v-if="getPhotoDocs.length>0" class="file-group">
								<text class="file-group-title">📷 现场照片</text>
								<view class="photo-grid">
									<view v-for="doc in getPhotoDocs" :key="doc.id" class="photo-item">
										<image :src="'http://localhost:3000'+doc.url" class="photo-thumb" mode="aspectFill" @click="previewImage(doc)" />
										<text class="photo-del" @click="deleteDoc(doc)">✕</text>
									</view>
								</view>
							</view>

							<view v-if="getDocumentDocs.length>0" class="file-group">
								<text class="file-group-title">📄 文档 (Word/Excel/PDF)</text>
								<view v-for="doc in getDocumentDocs" :key="doc.id" class="file-item">
									<view class="file-icon-box"><text class="file-icon">{{ getFileIcon(doc) }}</text></view>
									<view class="file-detail">
										<text class="file-name">{{ doc.name }}</text>
										<text class="file-size">{{ formatSize(doc.size) }}</text>
									</view>
									<view class="file-actions">
										<text class="file-download" @click="downloadFile(doc)">📥</text>
										<text class="file-delete" @click="deleteDoc(doc)">🗑️</text>
									</view>
								</view>
							</view>

							<view v-if="getOtherDocs.length>0" class="file-group">
								<text class="file-group-title">📎 其他文件</text>
								<view v-for="doc in getOtherDocs" :key="doc.id" class="file-item">
									<view class="file-icon-box"><text class="file-icon">{{ getFileIcon(doc) }}</text></view>
									<view class="file-detail">
										<text class="file-name">{{ doc.name }}</text>
										<text class="file-size">{{ formatSize(doc.size) }}</text>
									</view>
									<view class="file-actions">
										<text class="file-download" @click="downloadFile(doc)">📥</text>
										<text class="file-delete" @click="deleteDoc(doc)">🗑️</text>
									</view>
								</view>
							</view>

							<view v-if="currentDocs.length===0" class="empty-tip"><text>暂无文件，点击上方区域上传</text></view>
						</view>
					</view>
				</view>

			</view>
		</view>

	</view>
</template>

<script>
import { getMatches, getMatchDetail, updateRounds, setChampion } from '@/utils/api.js';

var API = (typeof window !== 'undefined' && window.location.hostname === 'localhost') 
    ? 'http://localhost:3000/api' 
    : '/api';

export default {
	data() {
		return {
			matches: [],
			showAdmin: false,
			adminLoggedIn: false,
			adminPassword: '',
			adminLoginError: '',
			adminTab: 'list',
			playerList: [],
			selectedMatchIdx: -1,
			fileMatchIdx: -1,
			matchNames: [],
			uploadCategory: 'poster',
			uploading: false,
			createForm: {
				title: '', date: '', time: '', location: '',
				signupStart: '', signupEnd: '', maxPlayers: '32'
			}
		}
	},
	computed: {
		currentDocs() {
			if (this.fileMatchIdx < 0 || !this.matches[this.fileMatchIdx]) return [];
			return this.matches[this.fileMatchIdx].documents || [];
		},
		getPosterDocs() {
			return this.currentDocs.filter(function(d) { return d.category === 'poster'; });
		},
		getPhotoDocs() {
			return this.currentDocs.filter(function(d) { return d.category === 'photo'; });
		},
		getDocumentDocs() {
			return this.currentDocs.filter(function(d) { return d.category === 'document'; });
		},
		getOtherDocs() {
			return this.currentDocs.filter(function(d) { return d.category !== 'poster' && d.category !== 'photo' && d.category !== 'document'; });
		}
	},
	onLoad() {
		this.loadMatches();
	},
	methods: {
		// ===== 首页 =====
		loadMatches() {
			var self = this;
			getMatches().then(function(list) {
				self.matches = list;
				self.matchNames = list.map(function(m) { return m.title; });
			}).catch(function(e) { console.error('加载失败', e); });
		},
		goDetail(match) {
		    console.log('点击赛事:', match.id, match.title);
		    uni.navigateTo({
		        url: '/pages/detail/detail?id=' + match.id,
		        fail: function(err) {
		            console.error('跳转失败:', err);
		            uni.showToast({
		                title: '跳转失败',
		                icon: 'none'
		            });
		        }
		    });
		},
		getMatchStatus(match) {
			if (match.cancelled) return '已取消';
			var now = new Date();
			var s = new Date(match.signupStart.replace(/-/g, '/'));
			var e = new Date(match.signupEnd.replace(/-/g, '/'));
			if (now < s) return '未开始';
			if (now <= e) return '报名中';
			return '已结束';
		},
		getStatusClass(match) {
			if (match.cancelled) return 'st-cancelled';
			var st = this.getMatchStatus(match);
			if (st === '报名中') return 'st-open';
			if (st === '已结束') return 'st-closed';
			return 'st-pending';
		},

		// ===== 登录 =====
		doAdminLogin() {
			if (!this.adminPassword.trim()) { this.adminLoginError = '请输入密码'; return; }
			var self = this;
			fetch(API + '/admin/matches', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', 'x-admin-password': this.adminPassword },
				body: JSON.stringify({ title:'__test__', date:'2099-01-01', time:'00:00', location:'test', signupStart:'2099-01-01 00:00', signupEnd:'2099-01-02 00:00', maxPlayers:0 })
			}).then(function(r) { return r.json().then(function(d){ return {s:r.status,d:d}; }); })
			.then(function(res) {
				if (res.s === 401) { self.adminLoginError = '密码错误'; }
				else {
					if (res.d && res.d.id) {
						fetch(API+'/admin/matches/'+res.d.id, {method:'DELETE',headers:{'x-admin-password':self.adminPassword}}).catch(function(){});
					}
					self.adminLoggedIn = true;
					self.adminLoginError = '';
					self.loadMatches();
				}
			}).catch(function() { self.adminLoginError = '无法连接服务器'; });
		},
		doAdminLogout() {
			this.adminLoggedIn = false;
			this.adminPassword = '';
			this.showAdmin = false;
		},

		// ===== 轮次 =====
		setRoundStatus(match, idx, status) {
			match.rounds[idx].status = status;
			this.saveRounds(match);
		},
		saveRounds(match) {
			updateRounds(match.id, match.rounds, this.adminPassword).then(function(res) {
				uni.showToast({ title: res.success?'已保存':'失败', icon: res.success?'success':'none', duration: 1000 });
			}).catch(function() { uni.showToast({ title:'网络错误', icon:'none' }); });
		},

		// ===== 冠军 =====
		saveChampion(match) {
			setChampion(match.id, match.champion, this.adminPassword).then(function(res) {
				uni.showToast({ title: res.success?'冠军已更新':'失败', icon: res.success?'success':'none' });
			}).catch(function() { uni.showToast({ title:'网络错误', icon:'none' }); });
		},

		// ===== 取消赛事 =====
		cancelMatch(match) {
			var self = this;
			uni.showModal({
				title: '取消赛事',
				content: '确定要取消「' + match.title + '」吗？取消后用户将无法报名。',
				editable: true,
				placeholderText: '请输入取消原因（选填）',
				success: function(res) {
					if (res.confirm) {
						var reason = res.content || '赛事已取消';
						fetch(API + '/admin/matches/' + match.id + '/cancel', {
							method: 'PUT',
							headers: { 'Content-Type': 'application/json', 'x-admin-password': self.adminPassword },
							body: JSON.stringify({ reason: reason })
						}).then(function(r) { return r.json(); }).then(function(d) {
							if (d.success) {
								uni.showToast({ title: '已取消', icon: 'success' });
								self.loadMatches();
							} else {
								uni.showToast({ title: d.error || '失败', icon: 'none' });
							}
						}).catch(function() { uni.showToast({ title: '网络错误', icon: 'none' }); });
					}
				}
			});
		},

		// ===== 恢复赛事 =====
		restoreMatch(match) {
			var self = this;
			uni.showModal({
				title: '恢复赛事',
				content: '确定要恢复「' + match.title + '」吗？',
				success: function(res) {
					if (res.confirm) {
						fetch(API + '/admin/matches/' + match.id + '/restore', {
							method: 'PUT',
							headers: { 'x-admin-password': self.adminPassword }
						}).then(function(r) { return r.json(); }).then(function(d) {
							if (d.success) {
								uni.showToast({ title: '已恢复', icon: 'success' });
								self.loadMatches();
							}
						}).catch(function() { uni.showToast({ title: '网络错误', icon: 'none' }); });
					}
				}
			});
		},

		// ===== 删除赛事 =====
		deleteMatch(match) {
			var self = this;
			uni.showModal({
				title: '删除赛事',
				content: '确定要永久删除「' + match.title + '」吗？此操作不可恢复！',
				success: function(res) {
					if (res.confirm) {
						fetch(API + '/admin/matches/' + match.id, {
							method: 'DELETE',
							headers: { 'x-admin-password': self.adminPassword }
						}).then(function(r) { return r.json(); }).then(function(d) {
							if (d.success) {
								uni.showToast({ title: '已删除', icon: 'success' });
								self.loadMatches();
							}
						}).catch(function() { uni.showToast({ title: '网络错误', icon: 'none' }); });
					}
				}
			});
		},

		// ===== 创建赛事 =====
		doCreateMatch() {
			var f = this.createForm;
			if (!f.title.trim()) { uni.showToast({title:'请填写名称',icon:'none'}); return; }
			if (!f.date.trim()) { uni.showToast({title:'请填写日期',icon:'none'}); return; }
			if (!f.location.trim()) { uni.showToast({title:'请填写地点',icon:'none'}); return; }
			var self = this;
			fetch(API + '/admin/matches', {
				method: 'POST',
				headers: { 'Content-Type':'application/json', 'x-admin-password': this.adminPassword },
				body: JSON.stringify({
					title:f.title, date:f.date, time:f.time||'8:00', location:f.location,
					signupStart:f.signupStart||f.date+' 08:00', signupEnd:f.signupEnd||f.date+' 18:00',
					maxPlayers:parseInt(f.maxPlayers)||32
				})
			}).then(function(r){return r.json();}).then(function(res){
				if (res.success) {
					uni.showToast({title:'创建成功',icon:'success'});
					self.createForm = {title:'',date:'',time:'',location:'',signupStart:'',signupEnd:'',maxPlayers:'32'};
					self.adminTab = 'list';
					self.loadMatches();
				} else { uni.showToast({title:res.error||'失败',icon:'none'}); }
			}).catch(function(){ uni.showToast({title:'网络错误',icon:'none'}); });
		},

		// ===== 报名管理 =====
		switchToPlayers() { this.adminTab = 'players'; },
		onMatchPick(e) {
			this.selectedMatchIdx = parseInt(e.detail.value);
			this.loadPlayers();
		},
		viewPlayersOfMatch(match) {
			var idx = this.matches.findIndex(function(m){return m.id===match.id;});
			this.selectedMatchIdx = idx;
			this.adminTab = 'players';
			this.loadPlayers();
		},
		loadPlayers() {
			if (this.selectedMatchIdx < 0) return;
			var match = this.matches[this.selectedMatchIdx];
			if (!match) return;
			var self = this;
			fetch(API+'/matches/'+match.id).then(function(r){return r.json();}).then(function(data){
				self.playerList = (data.registeredPlayers||[]).map(function(p,i){
					return {id:p.id||i, name:p.name, grade:p.grade, className:p.className, age:p.age, type:p.type};
				});
			}).catch(function(){ uni.showToast({title:'加载失败',icon:'none'}); });
		},
		deletePlayer(player) {
			var self = this;
			uni.showModal({
				title:'确认删除', content:'删除 '+player.name+' 的报名？',
				success:function(res){
					if(res.confirm){
						fetch(API+'/admin/players/'+player.id, {method:'DELETE',headers:{'x-admin-password':self.adminPassword}})
						.then(function(r){return r.json();}).then(function(d){
							if(d.success){ uni.showToast({title:'已删除',icon:'success'}); self.loadPlayers(); self.loadMatches(); }
						}).catch(function(){ uni.showToast({title:'失败',icon:'none'}); });
					}
				}
			});
		},

		// ===== 文件管理 =====
		viewFilesOfMatch(match) {
			var idx = this.matches.findIndex(function(m){return m.id===match.id;});
			this.fileMatchIdx = idx;
			this.adminTab = 'files';
		},
		onFileMatchPick(e) {
			this.fileMatchIdx = parseInt(e.detail.value);
		},
		isImage(doc) {
			if (!doc) return false;
			var t = (doc.type || '').toLowerCase();
			var n = (doc.name || '').toLowerCase();
			return t.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|bmp)$/.test(n);
		},
		getFileIcon(doc) {
			var n = (doc.name || '').toLowerCase();
			if (/\.(doc|docx)$/.test(n)) return '📝';
			if (/\.(xls|xlsx)$/.test(n)) return '📊';
			if (/\.pdf$/.test(n)) return '📕';
			if (/\.(ppt|pptx)$/.test(n)) return '📙';
			if (this.isImage(doc)) return '🖼️';
			return '📄';
		},
		formatSize(bytes) {
			if (!bytes) return '0 B';
			if (bytes < 1024) return bytes + ' B';
			if (bytes < 1024*1024) return (bytes/1024).toFixed(1) + ' KB';
			return (bytes/1024/1024).toFixed(1) + ' MB';
		},

		// 选择并上传文件
		chooseAndUpload() {
			var self = this;
			if (this.fileMatchIdx < 0) { uni.showToast({title:'请先选择赛事',icon:'none'}); return; }
			var match = this.matches[this.fileMatchIdx];
			if (!match) return;

			// #ifdef H5
			// H5 环境用 input[type=file]
			var input = document.createElement('input');
			input.type = 'file';
			input.multiple = true;
			input.accept = '*/*';
			input.onchange = function(e) {
				var files = e.target.files;
				if (!files || files.length === 0) return;
				self.uploadFiles(match, files);
			};
			input.click();
			// #endif

			// #ifndef H5
			// 非H5环境用 uni.chooseImage / uni.chooseFile
			uni.chooseImage({
				count: 9,
				success: function(res) {
					// uni.chooseImage 返回的是临时路径，需要用 uni.uploadFile
					self.uploadFilesUni(match, res.tempFilePaths);
				}
			});
			// #endif
		},

		// H5 上传
		uploadFiles(match, fileList) {
			var self = this;
			this.uploading = true;
			var formData = new FormData();
			formData.append('category', this.uploadCategory);
			for (var i = 0; i < fileList.length; i++) {
				formData.append('files', fileList[i]);
			}

			fetch(API + '/admin/matches/' + match.id + '/upload', {
				method: 'POST',
				headers: { 'x-admin-password': this.adminPassword },
				body: formData
			}).then(function(r) { return r.json(); }).then(function(d) {
				self.uploading = false;
				if (d.success) {
					uni.showToast({ title: '上传成功(' + d.files.length + '个)', icon: 'success' });
					self.loadMatches();
				} else {
					uni.showToast({ title: d.error || '上传失败', icon: 'none' });
				}
			}).catch(function() {
				self.uploading = false;
				uni.showToast({ title: '网络错误', icon: 'none' });
			});
		},

		// 非H5 上传
		uploadFilesUni(match, filePaths) {
			var self = this;
			this.uploading = true;
			var done = 0;
			var total = filePaths.length;

			for (var i = 0; i < filePaths.length; i++) {
				uni.uploadFile({
					url: API + '/admin/matches/' + match.id + '/upload',
					filePath: filePaths[i],
					name: 'files',
					formData: { category: this.uploadCategory },
					header: { 'x-admin-password': this.adminPassword },
					success: function() {
						done++;
						if (done >= total) {
							self.uploading = false;
							uni.showToast({ title: '上传成功', icon: 'success' });
							self.loadMatches();
						}
					},
					fail: function() {
						done++;
						if (done >= total) {
							self.uploading = false;
							uni.showToast({ title: '部分上传失败', icon: 'none' });
							self.loadMatches();
						}
					}
				});
			}
		},

		// 预览图片
		previewImage(doc) {
			var urls = this.currentDocs.filter(function(d) { return this.isImage(d); }.bind(this)).map(function(d) { return 'http://localhost:3000' + d.url; });
			var current = 'http://localhost:3000' + doc.url;
			uni.previewImage({ current: current, urls: urls });
		},

		// 下载文件
		downloadFile(doc) {
			var url = 'http://localhost:3000' + doc.url;
			// #ifdef H5
			window.open(url, '_blank');
			// #endif
			// #ifndef H5
			uni.downloadFile({
				url: url,
				success: function(res) {
					if (res.statusCode === 200) {
						uni.openDocument({ filePath: res.tempFilePath, showMenu: true });
					}
				}
			});
			// #endif
		},

		// 删除文件
		deleteDoc(doc) {
			var self = this;
			var match = this.matches[this.fileMatchIdx];
			if (!match) return;
			uni.showModal({
				title: '删除文件',
				content: '确定删除「' + doc.name + '」？',
				success: function(res) {
					if (res.confirm) {
						fetch(API + '/admin/matches/' + match.id + '/documents/' + doc.id, {
							method: 'DELETE',
							headers: { 'x-admin-password': self.adminPassword }
						}).then(function(r) { return r.json(); }).then(function(d) {
							if (d.success) {
								uni.showToast({ title: '已删除', icon: 'success' });
								self.loadMatches();
							}
						}).catch(function() { uni.showToast({ title: '失败', icon: 'none' }); });
					}
				}
			});
		}
	}
}
</script>

<style scoped>
.container { min-height: 100vh; background: #f5f5f5; padding-bottom: 80px; }

/* 横幅 */
.banner { background: linear-gradient(135deg,#1a5c2e,#2d8a4e); padding: 40px 20px; text-align: center; }
.banner-title { display: block; font-size: 26px; color: white; font-weight: bold; }
.banner-subtitle { display: block; font-size: 15px; color: rgba(255,255,255,0.8); margin-top: 8px; }

/* 赛事卡片 */
.section { padding: 16px; }
.section-title { font-size: 18px; font-weight: bold; color: #333; display: block; margin-bottom: 12px; }
.empty-tip { text-align: center; padding: 40px 0; color: #999; }
.match-card { background: white; border-radius: 12px; padding: 16px; margin-bottom: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
.match-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.match-title { font-size: 16px; font-weight: bold; color: #1a5c2e; flex: 1; }
.status-tag { font-size: 12px; padding: 2px 10px; border-radius: 12px; color: white; }
.st-open { background: #27ae60; }
.st-closed { background: #95a5a6; }
.st-pending { background: #f39c12; }
.st-cancelled { background: #e74c3c; }
.match-info text { display: block; font-size: 13px; color: #666; line-height: 1.8; }
.cancelled-bar { margin-top: 8px; padding: 6px 10px; background: #fdecea; border-radius: 8px; }
.cancelled-bar text { font-size: 13px; color: #e74c3c; }
.champion-bar { margin-top: 8px; padding: 6px 10px; background: #fff8e1; border-radius: 8px; }
.champion-bar text { font-size: 14px; color: #f39c12; font-weight: bold; }
.docs-hint { margin-top: 6px; }
.docs-hint text { font-size: 12px; color: #3498db; }

/* 浮动按钮 */
.admin-float-btn { position: fixed; right: 16px; bottom: 30px; background: linear-gradient(135deg,#1a5c2e,#2d8a4e); color: white; padding: 10px 16px; border-radius: 24px; font-size: 14px; box-shadow: 0 4px 12px rgba(26,92,46,0.4); z-index: 99999; }

/* 管理员面板 */
.admin-panel { min-height: 100vh; background: #f0f2f5; }
.admin-login { display: flex; align-items: center; justify-content: center; min-height: 100vh; background: linear-gradient(135deg,#1a5c2e,#2d8a4e); }
.admin-login-card { background: white; border-radius: 16px; padding: 40px 24px; width: 85%; max-width: 340px; text-align: center; }
.admin-login-icon { font-size: 44px; display: block; margin-bottom: 10px; }
.admin-login-title { font-size: 20px; font-weight: bold; color: #1a5c2e; display: block; margin-bottom: 20px; }
.admin-login-input { width: 100%; height: 42px; border: 2px solid #e0e0e0; border-radius: 10px; padding: 0 12px; font-size: 15px; margin-bottom: 14px; box-sizing: border-box; }
.admin-login-btn { width: 100%; height: 42px; background: linear-gradient(135deg,#1a5c2e,#2d8a4e); color: white; border: none; border-radius: 10px; font-size: 16px; font-weight: bold; }
.admin-login-error { color: #e74c3c; font-size: 13px; margin-top: 10px; display: block; }
.admin-back-link { display: block; margin-top: 16px; color: #999; font-size: 14px; }

/* 顶栏 */
.admin-topbar { background: linear-gradient(135deg,#1a5c2e,#2d8a4e); padding: 12px 14px; display: flex; justify-content: space-between; align-items: center; }
.admin-topbar-title { color: white; font-size: 17px; font-weight: bold; }
.admin-topbar-btns { display: flex; gap: 10px; }
.admin-back-btn,.admin-logout-btn { color: rgba(255,255,255,0.85); font-size: 13px; padding: 3px 10px; border: 1px solid rgba(255,255,255,0.4); border-radius: 12px; }

/* Tab */
.admin-tabs { display: flex; background: white; border-bottom: 1px solid #eee; }
.admin-tab { flex: 1; text-align: center; padding: 11px 0; font-size: 13px; color: #666; position: relative; }
.admin-tab-active { color: #1a5c2e; font-weight: bold; }
.admin-tab-active::after { content:''; position: absolute; bottom: 0; left: 15%; right: 15%; height: 3px; background: #1a5c2e; border-radius: 2px; }

.admin-content { padding: 12px; }

/* 赛事管理卡片 */
.admin-match-card { background: white; border-radius: 12px; padding: 14px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.05); }
.admin-match-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.admin-match-title { font-size: 15px; font-weight: bold; color: #1a5c2e; flex: 1; }
.admin-match-meta { font-size: 12px; color: #888; display: block; line-height: 1.7; }
.cancel-reason { font-size: 12px; color: #e74c3c; display: block; margin-top: 4px; }
.admin-label { font-size: 13px; font-weight: bold; color: #333; display: block; margin: 10px 0 6px; }

/* 轮次 */
.admin-rounds { border-top: 1px solid #f0f0f0; padding-top: 8px; }
.admin-round-row { display: flex; align-items: center; margin-bottom: 6px; flex-wrap: wrap; gap: 4px; }
.admin-round-name { font-size: 12px; font-weight: bold; color: #333; width: 55px; }
.admin-round-btns { display: flex; gap: 3px; }
.rbtn { font-size: 10px; padding: 2px 6px; border-radius: 8px; background: #f0f0f0; color: #666; }
.rbtn-on { background: #1a5c2e; color: white; }
.admin-round-input { flex: 1; min-width: 80px; height: 28px; border: 1px solid #e0e0e0; border-radius: 6px; padding: 0 6px; font-size: 11px; }

/* 冠军 */
.admin-champion { border-top: 1px solid #f0f0f0; padding-top: 8px; }
.admin-champion-row { display: flex; gap: 6px; }
.admin-champion-input { flex: 1; height: 34px; border: 1px solid #e0e0e0; border-radius: 8px; padding: 0 10px; font-size: 13px; }
.admin-champion-btn { height: 34px; padding: 0 14px; background: #f39c12; color: white; border: none; border-radius: 8px; font-size: 12px; line-height: 34px; }

/* 操作按钮 */
.admin-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; border-top: 1px solid #f0f0f0; padding-top: 10px; }
.admin-action-btn { flex: 1; min-width: 70px; height: 32px; font-size: 11px; border-radius: 8px; border: none; line-height: 32px; padding: 0 6px; }
.btn-players { background: #e8f5e9; color: #1a5c2e; border: 1px solid #c8e6c9; }
.btn-files { background: #e3f2fd; color: #1565c0; border: 1px solid #bbdefb; }
.btn-cancel { background: #fff3e0; color: #e65100; border: 1px solid #ffe0b2; }
.btn-restore { background: #e8f5e9; color: #2e7d32; border: 1px solid #c8e6c9; }
.btn-delete { background: #fce4ec; color: #c62828; border: 1px solid #f8bbd0; }

/* 创建表单 */
.admin-form { background: white; border-radius: 12px; padding: 18px 14px; }
.admin-form-title { font-size: 17px; font-weight: bold; color: #1a5c2e; display: block; text-align: center; margin-bottom: 14px; }
.form-item { margin-bottom: 12px; }
.form-label { font-size: 12px; color: #666; display: block; margin-bottom: 3px; }
.form-input { width: 100%; height: 38px; border: 1px solid #e0e0e0; border-radius: 8px; padding: 0 10px; font-size: 14px; box-sizing: border-box; }
.form-row { display: flex; gap: 8px; }
.form-half { flex: 1; }
.admin-create-btn { width: 100%; height: 42px; background: linear-gradient(135deg,#1a5c2e,#2d8a4e); color: white; border: none; border-radius: 10px; font-size: 15px; font-weight: bold; margin-top: 6px; }

/* 报名管理 */
.admin-player-filter { background: white; border-radius: 10px; padding: 10px 12px; margin-bottom: 10px; display: flex; align-items: center; gap: 8px; }
.filter-label { font-size: 13px; font-weight: bold; color: #333; white-space: nowrap; }
.filter-pick { display: flex; justify-content: space-between; align-items: center; flex: 1; padding: 7px 10px; background: #f5f5f5; border-radius: 8px; font-size: 13px; }
.filter-arrow { font-size: 10px; color: #999; }
.player-count { display: block; text-align: center; font-size: 12px; color: #999; margin-bottom: 8px; }
.player-row { background: white; border-radius: 10px; padding: 10px 12px; margin-bottom: 6px; display: flex; align-items: center; gap: 10px; }
.player-avatar { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg,#1a5c2e,#2d8a4e); color: white; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: bold; flex-shrink: 0; }
.player-info { flex: 1; }
.player-name { font-size: 14px; font-weight: bold; color: #333; display: block; }
.player-meta { font-size: 11px; color: #999; display: block; margin-top: 2px; }
.player-del { font-size: 18px; padding: 4px 8px; }

/* 文件管理 */
.upload-section { background: white; border-radius: 12px; padding: 14px; margin-bottom: 12px; }
.upload-category { margin-bottom: 10px; }
.category-btns { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 4px; }
.cat-btn { font-size: 12px; padding: 4px 10px; border-radius: 14px; background: #f0f0f0; color: #666; }
.cat-on { background: #1a5c2e; color: white; }
.upload-area { border: 2px dashed #c8e6c9; border-radius: 12px; padding: 30px 20px; text-align: center; background: #f9fdf9; }
.upload-icon { font-size: 36px; display: block; margin-bottom: 8px; }
.upload-text { font-size: 15px; color: #1a5c2e; font-weight: bold; display: block; }
.upload-hint { font-size: 12px; color: #999; display: block; margin-top: 4px; }
.uploading-tip { text-align: center; padding: 10px; color: #f39c12; font-size: 14px; }

.files-section { background: white; border-radius: 12px; padding: 14px; }
.file-group { margin-bottom: 14px; }
.file-group-title { font-size: 14px; font-weight: bold; color: #333; display: block; margin-bottom: 8px; padding-bottom: 4px; border-bottom: 1px solid #f0f0f0; }
.file-item { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid #f8f8f8; }
.file-thumb { width: 50px; height: 50px; border-radius: 8px; flex-shrink: 0; }
.file-icon-box { width: 50px; height: 50px; border-radius: 8px; background: #f5f5f5; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.file-icon { font-size: 24px; }
.file-detail { flex: 1; }
.file-name { font-size: 13px; color: #333; display: block; word-break: break-all; }
.file-size { font-size: 11px; color: #999; display: block; margin-top: 2px; }
.file-actions { display: flex; gap: 8px; }
.file-download,.file-delete { font-size: 18px; padding: 4px; }

.photo-grid { display: flex; flex-wrap: wrap; gap: 8px; }
.photo-item { position: relative; width: 100px; height: 100px; }
.photo-thumb { width: 100px; height: 100px; border-radius: 8px; }
.photo-del { position: absolute; top: 2px; right: 2px; background: rgba(0,0,0,0.5); color: white; width: 20px; height: 20px; border-radius: 50%; font-size: 12px; text-align: center; line-height: 20px; }
</style>