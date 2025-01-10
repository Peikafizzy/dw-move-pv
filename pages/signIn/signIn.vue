<template>
	<view class="">
		<!-- <up-navbar title="每日签到" placeholder="">
			<template #left>
				<view class="u-nav-slot flex">
					<up-icon name="arrow-left" size="19" @click="back"></up-icon>
				</view>
			</template>
			<template #right>
				<view class="text-[#55aaff]" @click="toRecord">
					签到记录
				</view>
			</template>
		</up-navbar> -->
		<!-- <image src="@/static/image/locate.jpg" mode="aspectFill" class="w-full h-[450px]"></image> -->
		<view class="h-[50vh] overflow-hidden">
			<Map />
		</view>
		<view class="text-center flex flex-col items-center mt-[40px] relative pb-[50px]">
			<view
				class="text-[#55aaff] absolute text-[13px] bottom-[60px] right-[10px] w-[36px] h-[36px] rounded-[26px] bg-white p-[8px]"
				@click="toRecord">
				签到记录
			</view>
			<up-steps :current="state.signRecordList.length" activeIcon="checkmark-circle-fill" direction="column"
				activeColor="#00aaff" v-if="state.signRecordList.length">
				<up-steps-item :title="item.label" v-for="item in state.signRecordList" :key="item"
					iconSize="20"></up-steps-item>
			</up-steps>
			<up-empty mode="data" text="今日还未签到" v-else />
			<view class="w-[250px] fixed bottom-10">
				<up-button type="primary" :text="state.currentTime+' 签到'" shape="circle" :disabled="!state.whetherSign"
					@click="enterH5FaceVerify"></up-button>
			</view>
		</view>
		<!-- <view class="text-[#999] text-[13px] mt-[10px]">今日你还未签到</view> -->
	</view>
</template>

<script setup>
	import Map from '../map/index'
	import {
		moment,
	} from '@/utils/day';
	// #ifndef H5
	const h5FaceVerifyPlugin = uni.requireNativePlugin('DC-WBH5FaceVerifyService');
	// #endif
	import {
		onShow,
		onHide
	} from '@dcloudio/uni-app'
	import {
		computed,
		reactive,
		ref
	} from 'vue';
	import {
		useUserStore
	} from '@/stores/modules/user'
	const userStore = useUserStore()
	const state = reactive({
		whetherSign: 0,
		signRecordId: '',
		signRecordList: [],
		timer: undefined,
		currentTime: moment(undefined, 3),
	})
	const back = () => {
		uni.navigateBack({
			delta: 1
		})
	}
	const toRecord = () => {
		uni.navigateTo({
			url: '/pages/signIn/index'
		})
	}
	const init = async () => {
		const {
			retCode,
			result
		} = await uni.Request.listUserTodaySign()
		if (retCode == '000') {
			state.signRecordList = result.signRecordList.map((item, index) => {
				let arr = ["一", "二", "三", "四", "五", "六", "七", "八", "九"]
				return {
					label: `第${arr[index]}次 ${item.signStartTime}~${item.signEndTime}`
				}
			})
			state.whetherSign = result.whetherSign
			state.signRecordId = result.signRecordId
		}
	}
	const enterH5FaceVerify = async () => {
		const {
			retCode,
			result
		} = await uni.Request.getFaceCheckLink({
			userPhone: userStore.userInfo.userPhone,
			nickName: userStore.userInfo.nickName,
			idNumber: userStore.userInfo.idNumber
		})
		if (retCode == '000') {
			let orderNo = result.match(/orderNo=([^&]+)&/)[1]
			let url = result; //拉起h5刷脸的url
			let thirdurl = "http://se.rohest.cn"; //h5刷脸完成后要跳转的接入方的url，这个接入方填写自己的url
			console.log(thirdurl, url);
			h5FaceVerifyPlugin.startH5FaceVerify({
				h5faceurl: url,
				h5thirdurl: thirdurl
			}, result => {
				console.log(result, "H5刷脸后跳转到thirdurl所在h5页面的回调");
				uni.Request.queryFacialVerificationResults({
					userPhone: userStore.userInfo.userPhone,
					orderNo: orderNo,
					whetherSave: 0,
					getFile: '2'
				}).then(async res => {
					if (res.retCode == '000') {
						const {
							retCode,
							retMessage
						} = await uni.Request.signIn({
							signRecordId: state.signRecordId,
							address:userStore.address
						})
						if (retCode == '000') {
							uni.showToast({
								icon: 'none',
								title: retMessage
							})
						}
					}
				})
				h5FaceVerifyPlugin.destroyH5Activity(null); //调用关闭插件的webView.
				//uniapp todo 接入方自己的逻辑

			}, result => {
				//如果是jsonobject需要转String
				console.log(result, "自定义回调");
				//uniapp todo 接入方自己的逻辑
			});
		}
	}
	onShow(() => {
		init()
		state.timer = setInterval(() => {
			state.currentTime = moment(undefined, 3)
		}, 1000)
	})
	onHide(() => {
		clearInterval(state.timer)
	})
</script>

<style lang="scss" scoped>
	:deep(.u-steps-item__content--column) {
		margin-top: 0px !important;
		padding-bottom: 24px !important;
		font-size: 14px;
	}
</style>