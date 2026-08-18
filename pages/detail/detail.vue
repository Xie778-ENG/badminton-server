<template>
	<view class="container">
		<view v-if="match" class="detail-card">
			<view class="detail-header">
				<text class="detail-title">{{ match.title }}</text>
				<text :class="['status-tag', statusClass]">{{ statusText }}</text>
			</view>
			<view class="detail-info">
				<text>📅 {{ match.date }} {{ match.time }}</text>
				<text>📍 {{ match.location }}</text>
				<text>👥 {{ match.players || 0 }} / {{ match.maxPlayers }} 人</text>
			</view>

			<!-- 报名中才显示报名表单 -->
			<view v-if="statusText === '报名中' && !match.cancelled" class="signup-section">
				<text class="section-label">📝 立即报名</text>
				<view class="form-item">
					<text class="form-label">姓名</text>
					<input class="form-input" v-model="form.name" placeholder="请输入姓名" />
				</view>
				<view class="form-row">
					<view class="form-item form-half">
						<text class="form-label">年级</text>
						<input class="form-input" v-model="form.grade" placeholder="例: 初二" />
					</view>
					<view class="form-item form-half">
						<text class="form-label">班级</text>
						<input class="form-input" v-model="form.className" placeholder="例: 3班" />
					</view>
				</view>
				<view class="form-row">
					<view class="form-item form-half">
						<text class="form-label">年龄</text>
						<input class="form-input" type="number" v-model="form.age" placeholder="14" />
					</view>
					<view class="form-item form-half">
						<text class="form-label">类型</text>
						<picker :range="['单打','团体']" @change="onTypePick">
							<view class="form-input picker-input">
								<text>{{ form.type || '请选择' }}</text>
							</view>
						</picker>
					</view>
				</view>
				<button class="signup-btn" @click="doSignup">🏸 提交报名</button>
			</view>

			<!-- 非报名中状态 -->
			<view v-else-if="match.cancelled" class="tip-box tip-cancel">
				<text>⚠️ 该赛事已取消{{ match.cancelReason ? '：' + match.cancelReason : '' }}</text>
			</view>
			<view v-else-if="statusText === '未开始'" class="tip-box tip-pending">
				<text>⏳ 报名尚未开始，请耐心等待</text>
			</view>
			<view v-else-if="statusText === '已结束'" class="tip-box tip-closed">
				<text>🔒 报名已截止</text>
			</view>

			<!-- 冠军 -->
			<view v-if="match.champion && !match.cancelled" class="champion-box">
				<text>🏆 冠军: {{ match.champion }}</text>
			</view>

			<!-- 附件 -->
			<view v-if="match.documents && match.documents.length > 0" class="docs-section">
				<text class="section-label">📎 相关附件</text>
				<view v-for="doc in match.documents" :key="doc.id" class="doc-item" @click="downloadDoc(doc)">
					<text class="doc-icon">{{ getFileIcon(doc) }}</text>
					<text class="doc-name">{{ doc.name }}</text>
					<text class="doc-download">📥</text>
				</view>
			</view>
		</view>

		<view v-else class="loading-tip"><text>加载中...</text></view>
	</view>
</template>

<script>
var API = (typeof window !== 'undefined' && window.location.hostname === 'localhost') 
    ? 'http://localhost:3000/api' 
    : '/api';

export default {
	data() {
		return {
			matchId: '',
			match: null,
			form: {
				name: '',
				grade: '',
				className: '',
				age: '',
				type: '单打'
			}
		}
	},
	computed: {
		statusText() {
		    if (!this.match || !this.match.signupStart) return '';
		    if (this.match.cancelled) return '已取消';
		    var now = new Date();
		    var s = new Date(this.match.signupStart.replace(/-/g, '/'));
		    var e = new Date(this.match.signupEnd.replace(/-/g, '/'));
		    if (now < s) return '未开始';
		    if (now <= e) return '报名中';
		    return '已结束';
		},
		statusClass() {
			var st = this.statusText;
			if (st === '报名中') return 'st-open';
			if (st === '已结束') return 'st-closed';
			if (st === '已取消') return 'st-cancelled';
			return 'st-pending';
		}
	},
	onLoad(options) {
		this.matchId = options.id;
		console.log('详情页收到参数:', options);
		this.loadDetail();
	},
	methods: {
		loadDetail() {
		    var self = this;
		    uni.request({
		        url: API + '/matches/' + this.matchId,
		        success: function(res) {
		            if (res.statusCode === 200 && res.data) {
		                self.match = res.data;
		            } else {
		                uni.showToast({ title: '赛事不存在', icon: 'none' });
		            }
		        },
		        fail: function() {
		            uni.showToast({ title: '无法连接服务器', icon: 'none' });
		        }
		    });
		},
		onTypePick(e) {
			this.form.type = e.detail.value == 0 ? '单打' : '团体';
		},
		doSignup() {
		    var f = this.form;
		    if (!f.name.trim()) { uni.showToast({ title: '请填写姓名', icon: 'none' }); return; }
		    if (!f.grade.trim()) { uni.showToast({ title: '请填写年级', icon: 'none' }); return; }
		    if (!f.className.trim()) { uni.showToast({ title: '请填写班级', icon: 'none' }); return; }
		    if (!f.age) { uni.showToast({ title: '请填写年龄', icon: 'none' }); return; }
		
		    var self = this;
		    uni.request({
		        url: API + '/matches/' + this.matchId + '/signup',   // ← 改成 signup
		        method: 'POST',
		        header: { 'Content-Type': 'application/json' },
		        data: {
		            name: f.name,
		            grade: f.grade,
		            className: f.className,
		            age: parseInt(f.age),
		            type: f.type
		        },
		        success: function(res) {
		            if (res.data.success) {
		                uni.showToast({ title: '报名成功！', icon: 'success' });
		                self.loadDetail();
		                self.form = { name: '', grade: '', className: '', age: '', type: '单打' };
		            } else {
		                uni.showToast({ title: res.data.error || '报名失败', icon: 'none' });
		            }
		        },
		        fail: function() {
		            uni.showToast({ title: '网络错误', icon: 'none' });
		        }
		    });
		},
		getFileIcon(doc) {
			var n = (doc.name || '').toLowerCase();
			if (/\.(doc|docx)$/.test(n)) return '📝';
			if (/\.(xls|xlsx)$/.test(n)) return '📊';
			if (/\.pdf$/.test(n)) return '📕';
			if (/\.(ppt|pptx)$/.test(n)) return '📙';
			if (/\.(jpg|jpeg|png|gif|webp)$/.test(n)) return '🖼️';
			return '📄';
		},
		downloadDoc(doc) {
			var url = 'http://localhost:3000' + doc.url;
			uni.downloadFile({
				url: url,
				success: function(res) {
					if (res.statusCode === 200) {
						uni.openDocument({ filePath: res.tempFilePath, showMenu: true });
					}
				}
			});
		}
	}
}
</script>

<style scoped>
.container { min-height: 100vh; background: #f5f5f5; padding: 16px; }
.loading-tip { text-align: center; padding: 60px 0; color: #999; }
.detail-card { background: white; border-radius: 12px; padding: 18px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
.detail-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.detail-title { font-size: 18px; font-weight: bold; color: #1a5c2e; flex: 1; }
.status-tag { font-size: 12px; padding: 2px 10px; border-radius: 12px; color: white; }
.st-open { background: #27ae60; }
.st-closed { background: #95a5a6; }
.st-pending { background: #f39c12; }
.st-cancelled { background: #e74c3c; }
.detail-info text { display: block; font-size: 14px; color: #666; line-height: 2; }
.section-label { font-size: 16px; font-weight: bold; color: #333; display: block; margin: 18px 0 10px; }
.signup-section { border-top: 1px solid #f0f0f0; padding-top: 10px; }
.form-item { margin-bottom: 10px; }
.form-label { font-size: 12px; color: #666; display: block; margin-bottom: 3px; }
.form-input { width: 100%; height: 38px; border: 1px solid #e0e0e0; border-radius: 8px; padding: 0 10px; font-size: 14px; box-sizing: border-box; }
.picker-input { display: flex; align-items: center; color: #333; }
.form-row { display: flex; gap: 8px; }
.form-half { flex: 1; }
.signup-btn { width: 100%; height: 44px; background: linear-gradient(135deg,#1a5c2e,#2d8a4e); color: white; border: none; border-radius: 10px; font-size: 16px; font-weight: bold; margin-top: 8px; }
.tip-box { padding: 16px; border-radius: 10px; text-align: center; margin-top: 16px; }
.tip-box text { font-size: 14px; }
.tip-cancel { background: #fdecea; }
.tip-cancel text { color: #e74c3c; }
.tip-pending { background: #fff8e1; }
.tip-pending text { color: #f39c12; }
.tip-closed { background: #f5f5f5; }
.tip-closed text { color: #999; }
.champion-box { margin-top: 16px; padding: 12px; background: #fff8e1; border-radius: 10px; text-align: center; }
.champion-box text { font-size: 16px; color: #f39c12; font-weight: bold; }
.docs-section { border-top: 1px solid #f0f0f0; padding-top: 10px; }
.doc-item { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid #f8f8f8; }
.doc-icon { font-size: 22px; }
.doc-name { flex: 1; font-size: 13px; color: #333; }
.doc-download { font-size: 18px; }
</style>