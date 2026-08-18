<template>
	<view class="page">
		<view class="page-title-bar">请填写报名信息</view>

		<view class="form-area">
			<view class="form-row form-header-row">
				<text class="form-label">报名年级：</text>
			</view>
			<view class="form-row form-input-row">
				<input class="my-input" type="text" v-model="form.grade" placeholder="请输入年级，如：初一" />
			</view>

			<view class="form-row form-header-row">
				<text class="form-label">报名班级：</text>
			</view>
			<view class="form-row form-input-row">
				<input class="my-input" type="text" v-model="form.className" placeholder="请输入班级，如：3班" />
			</view>

			<view class="form-row form-header-row">
				<text class="form-label">报名岁数：</text>
			</view>
			<view class="form-row form-input-row">
				<input class="my-input" type="number" v-model="form.age" placeholder="请输入岁数" />
			</view>

			<view class="form-row form-header-row">
				<text class="form-label">报名姓名：</text>
			</view>
			<view class="form-row form-input-row">
				<input class="my-input" type="text" v-model="form.name" placeholder="请输入姓名" />
			</view>

			<view class="form-row form-header-row upload-row" @click="chooseImage">
				<text class="form-label">学生证：{{ form.studentCard ? '✅ 已上传（点击重新上传）' : '📷 点击上传学生证图片' }}</text>
			</view>
			<view class="form-row form-input-row" v-if="form.studentCard">
				<image :src="form.studentCard" class="preview-img" mode="aspectFit" @click="previewImg"></image>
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
					grade: '',
					className: '',
					age: '',
					name: '',
					studentCard: ''
				}
			}
		},
		onLoad(options) {
			if (options.matchId) {
				this.matchId = options.matchId
			}
		},
		methods: {
			chooseImage() {
				var self = this
				uni.chooseImage({
					count: 1,
					sizeType: ['compressed'],
					sourceType: ['album', 'camera'],
					success(res) {
						self.form.studentCard = res.tempFilePaths[0]
						uni.showToast({ title: '上传成功', icon: 'success' })
					}
				})
			},
			previewImg() {
				if (this.form.studentCard) {
					uni.previewImage({ urls: [this.form.studentCard] })
				}
			},
			submit() {
				var f = this.form
				if (!f.grade || !f.grade.trim()) { uni.showToast({ title: '请填写报名年级', icon: 'none' }); return }
				if (!f.className || !f.className.trim()) { uni.showToast({ title: '请填写报名班级', icon: 'none' }); return }
				if (!f.age || !f.age.trim()) { uni.showToast({ title: '请填写报名岁数', icon: 'none' }); return }
				if (!f.name || !f.name.trim()) { uni.showToast({ title: '请填写报名姓名', icon: 'none' }); return }
				if (!f.studentCard) { uni.showToast({ title: '请上传学生证图片', icon: 'none' }); return }

				console.log('单打报名数据：', JSON.parse(JSON.stringify(f)))
				uni.showToast({ title: '🎉 报名成功！', icon: 'success' })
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