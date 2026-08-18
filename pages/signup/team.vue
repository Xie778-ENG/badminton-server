<template>
	<view class="page">
		<view class="page-title-bar">请填写报名信息（团体）</view>

		<view class="form-area">
			<view class="form-row form-header-row">
				<text class="form-label">代表班级 / 团体名称：</text>
			</view>
			<view class="form-row form-input-row">
				<input class="my-input" type="text" v-model="form.teamName" placeholder="如：初二3班 / 飞羽队" />
			</view>
		</view>

		<!-- 4个选手 -->
		<view class="player-section" v-for="(player, idx) in form.players" :key="idx">
			<view class="player-title">🏸 第 {{ idx + 1 }} 位选手</view>

			<view class="form-area">
				<view class="form-row form-header-row">
					<text class="form-label">选手姓名：</text>
				</view>
				<view class="form-row form-input-row">
					<input class="my-input" type="text" v-model="form.players[idx].name" placeholder="请输入姓名" />
				</view>

				<view class="form-row form-header-row">
					<text class="form-label">选手岁数：</text>
				</view>
				<view class="form-row form-input-row">
					<input class="my-input" type="number" v-model="form.players[idx].age" placeholder="请输入岁数" />
				</view>

				<view class="form-row form-header-row upload-row" @click="chooseImage(idx)">
					<text class="form-label">学生证：{{ player.studentCard ? '✅ 已上传（点击重新上传）' : '📷 点击上传学生证图片' }}</text>
				</view>
				<view class="form-row form-input-row" v-if="player.studentCard">
					<image :src="player.studentCard" class="preview-img" mode="aspectFit" @click="previewImg(player.studentCard)"></image>
				</view>
			</view>
		</view>

		<view class="bottom-btns">
			<button class="btn-back" @click="goBack">返回</button>
			<button class="btn-submit" @click="submit">提交报名</button>
		</view>
	</view>
</template>

<script>
	export default {
		data() {
			return {
				matchId: '',
				form: {
					teamName: '',
					players: [
						{ name: '', age: '', studentCard: '' },
						{ name: '', age: '', studentCard: '' },
						{ name: '', age: '', studentCard: '' },
						{ name: '', age: '', studentCard: '' }
					]
				}
			}
		},
		onLoad(options) {
			if (options.matchId) {
				this.matchId = options.matchId
			}
		},
		methods: {
			chooseImage(idx) {
				var self = this
				uni.chooseImage({
					count: 1,
					sizeType: ['compressed'],
					sourceType: ['album', 'camera'],
					success(res) {
						self.$set(self.form.players[idx], 'studentCard', res.tempFilePaths[0])
						uni.showToast({ title: '上传成功', icon: 'success' })
					}
				})
			},
			previewImg(url) {
				uni.previewImage({ urls: [url] })
			},
			submit() {
				var f = this.form
				if (!f.teamName || !f.teamName.trim()) { uni.showToast({ title: '请填写代表班级/团体名称', icon: 'none' }); return }
				for (var i = 0; i < f.players.length; i++) {
					if (!f.players[i].name || !f.players[i].name.trim()) { uni.showToast({ title: '请填写第' + (i+1) + '位选手姓名', icon: 'none' }); return }
					if (!f.players[i].age || !f.players[i].age.trim()) { uni.showToast({ title: '请填写第' + (i+1) + '位选手岁数', icon: 'none' }); return }
					if (!f.players[i].studentCard) { uni.showToast({ title: '请上传第' + (i+1) + '位选手的学生证', icon: 'none' }); return }
				}
				console.log('团体报名数据：', JSON.parse(JSON.stringify(f)))
				uni.showToast({ title: '🎉 团体报名成功！', icon: 'success' })
				setTimeout(function() {
					uni.navigateBack()
				}, 1500)
			},
			goBack() {
				uni.navigateBack()
			}
		}
	}
</script>

<style scoped>
	.page { padding: 20rpx; background: #f5f5f5; min-height: 100vh; padding-bottom: 140rpx; }
	.page-title-bar {
		font-size: 36rpx; font-weight: bold; color: #fff;
		background: linear-gradient(135deg, #5b9bd5, #2e75b6);
		padding: 24rpx 30rpx; border-radius: 12rpx;
		text-align: center; margin-bottom: 30rpx;
	}
	.player-section { margin-bottom: 30rpx; }
	.player-title {
		font-size: 30rpx; font-weight: bold; color: #2e75b6;
		margin-bottom: 16rpx; padding-left: 10rpx;
	}
	.form-area { background: #fff; border-radius: 16rpx; overflow: hidden; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.08); }
	.form-row { width: 100%; }
	.form-header-row { background: linear-gradient(135deg, #5b9bd5, #2e75b6); padding: 18rpx 24rpx; margin-top: 2rpx; }
	.form-label { font-size: 28rpx; color: #fff; font-weight: bold; }
	.form-input-row { background: #eef3f9; padding: 0; border-bottom: 1rpx solid #d0dbe8; }
	.my-input { width: 100%; padding: 24rpx; font-size: 30rpx; color: #333; background: transparent; box-sizing: border-box; }
	.upload-row { cursor: pointer; }
	.preview-img { width: 240rpx; height: 160rpx; border-radius: 8rpx; margin: 16rpx 24rpx; border: 1rpx solid #ddd; }

	.bottom-btns { position: fixed; bottom: 0; left: 0; right: 0; display: flex; gap: 20rpx; padding: 20rpx 30rpx; background: #fff; box-shadow: 0 -4rpx 12rpx rgba(0,0,0,0.08); }
	.btn-back { flex: 1; background: #f0f0f0; color: #666; border: none; border-radius: 12rpx; font-size: 30rpx; padding: 20rpx 0; }
	.btn-submit { flex: 1; background: linear-gradient(135deg, #43cea2, #185a9d); color: #fff; border: none; border-radius: 12rpx; font-size: 30rpx; padding: 20rpx 0; }
</style>