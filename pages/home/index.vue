<template>
	<view class="flex flex-col">
		<view class="absolute h-[200px] w-full bg-[#00aaff] rounded-b-[24px]">
		</view>
		<view class="p-[16px]">
			<view class="flex items-center m-[10px]">
				<up-avatar :src="uni.BASE_FILE_URL+ userStore.userInfo.avatar" :size="60"></up-avatar>
				<view class="p-[10px] z-10">
					<view class="text-white py-[5px]">
						{{userStore.userInfo.nickName}}
					</view>
					<view class="text-[#eee]">
						{{userStore.userInfo.type =='5'?'非羁押人员':userStore.userInfo.job}}
					</view>
				</view>
			</view>
			<view
				class="bg-[#0055ff] text-white mt-[40px] mx-[10px] p-[10px] rounded-t-[10rpx] flex justify-between z-10 relative">
				<view class="">
					{{state.currentTime}}
				</view>
				<view class="">
					{{state.currentDate}}
				</view>
			</view>
			<!-- 金刚区 -->
			<view
				class="bg-white rounded-[16px] p-[15px] border border-[#ccc] border-solid grid grid-cols-4 gap-3 z-10 relative">
				<view class="flex flex-col items-center" v-for="item in state.menuList" :key="item.name"
					@click="onJump(item.path)">
					<up-icon :name="fullIcon(item.icon)" size="32"></up-icon>
					<view class="text-[13px] my-[6px]">{{item.name}}</view>
				</view>
			</view>
			<view class="mt-[10px] bg-white rounded-[16px] p-[15px] border border-[#ccc] border-solid text-center"
				v-if="userStore.userInfo.type=='5'">
				<img :src="state.codeImg" class="w-[250px] h-[250px]"></img>
			</view>
			<view class="my-[20px]" v-if="userStore.userInfo.type=='3'">
				<text class="ml-[10px]">待办审批</text>
				<view class="text-[13px] bg-white rounded-[8px] border border-[#ccc] border-solid my-[10px] p-[10px]">
					<view class="" v-if="state.paddingList.length">
						<view class="flex justify-between items-center py-[6px]" v-for="item in state.paddingList"
							@click="toDeal(item)" :key="item">
							<view class="flex space-x-2 items-center">
								<view class="border-[4px] w-0 h-0 rounded-[4px] border-solid border-[#2979ff]">
								</view>
								<view class="u-line-1">
									{{item.content}}
								</view>
							</view>
							<u-icon name="arrow-right"></u-icon>
						</view>
					</view>
					<up-empty mode="data" text="暂无待办事项" v-else />
				</view>
			</view>
		</view>
		<!-- 视频 -->
		<view class="fixed right-[10px] bottom-[100px]">
			<u-icon name="question-circle-fill" size="36" @click="playMp4"></u-icon>
		</view>
		<view class="overlay" v-if="state.videoShow" @click="closeVideo">
			<view class="relative font-bold ">
				<u-icon name="close" class="absolute right-0 top-0 z-20" size="20" color="#fff"
					@click="closeVideo"></u-icon>
				<video ref="videoRef" id="videoplay" :src="uni.BASE_FILE_URL+state.mp4Url" :show-mute-btn="true"></video>
			</view>
		</view>
		<up-modal :show="state.messageShow" title="提示" :content='state.message'
			@confirm="state.messageShow=false"></up-modal>
		<!-- 自定义tabbar -->
		<Tabbar :type="userStore.userInfo.type"></Tabbar>
	</view>
</template>

<script setup>
	import {
		computed,
		reactive,
		ref,
	} from 'vue';
	import {
		useUserStore
	} from '@/stores/modules/user'
	import {
		useLocalStore
	} from '@/stores/modules/locate'
	import {
		onLoad,
		onShow,
		onHide
	} from '@dcloudio/uni-app'
	import {
		moment,
		getDayOfWeek
	} from '@/utils/day';
	import {
		getObjectURL
	} from '@/utils/tools';
	import Tabbar from '@/components/Tabbar';
	import cellGroup from '../../uni_modules/uview-plus/components/u-cell-group/cellGroup';
	const userStore = useUserStore()
	const localStore = useLocalStore()
	const state = reactive({
		videoShow: false,
		messageShow: false,
		loading: false,
		message: '',
		info: '',
		currentTime: '',
		currentDate: '',
		codeImg: '',
		mp4Url: '',
		timer: '',
		paddingList: [],
		menuList: []
	})
	const fullIcon = (type) => {
		state.info = uni.getSystemInfoSync()
		return '../../static/icon/' + type + '.png'
	}
	const onJump = (path) => {
		uni.navigateTo({
			url: path
		})
	}
	const videoRef = ref(null)
	const closeVideo = async() => {
		state.videoShow = false
		// uni.createSelectorQuery().select("#videoplay").
	}
	const toDeal = (item) => {
		console.log(item);

		if (item.bizType == '0') {
			uni.navigateTo({
				url: '/pages/leave/detail?id=' + item.bizId,
			});
		} else if (item.bizType == '1') {
			uni.navigateTo({
				url: '/pages/signIn/detail?id=' + item.bizId,
			});
		} else if (item.bizType == '2') {
			uni.navigateTo({
				url: '/pages/admin/appeal/detail?id=' + item.bizId,
			});
		}

	};
	const playMp4 = () => {
		if (state.mp4Url) state.videoShow = true;
		else uni.showToast({
			icon: 'none',
			title: '暂无操作视频'
		})
	}
	const init = async () => {
		//获取菜单列表
		const {
			retCode,
			result
		} = await uni.Request.getUserAppResource()
		if (retCode == '000')
			state.menuList = result
		//获取视频
		let api = {
			3: uni.Request.getChargeOperateVideo,
			5: uni.Request.getNonCustodialOperateVideo
		}
		const res = await api[userStore.userInfo.type]()
		if (res.retCode == '000')
			state.mp4Url = res.result.configValue
		if (userStore.userInfo.type == '5') {
			// 最新一条消息
			const res2 = await uni.Request.getHomePageMessage()
			if (res2.retCode == '000') {
				if (res2.result) {
					state.messageShow = true
					state.message = res2.result
				}
			}
			//获取二维码
			const res1 = await uni.Request.generateCodeToStream({
				apiFile: 111
			})
			if (res1.retCode == '000') {
				state.codeImg = res1.result.qrCode
			}

		} else {
			// 待办审批
			const res1 = await uni.Request.listPendApprovalMessage()
			if (res1.retCode == '000') {
				state.paddingList = res1.result
			}
		}
	}
	const getInfo = async () => {
		const {
			retCode,
			result
		} = await uni.Request.getUserDetail()
		if (retCode == '000') {
			userStore.setUserInfo('nickName', result.nickName)
			userStore.setUserInfo('avatar', result.avatar)
			userStore.setUserInfo('userPhone', result.userPhone)
			userStore.setUserInfo('idNumber', result.idNumber)
			userStore.setUserInfo('job', result.job ? '检察官' : '民警')
		}
	}
	const getNowTime = () => {
		state.currentTime = moment(undefined, 4)
		state.currentDate = moment(undefined, 6) + ' ' + getDayOfWeek()
	}
	onShow(() => {
		if (userStore.userInfo.type == '5')
			localStore.saveInterval()
		getNowTime()
		state.timer = setInterval(() => {
			getNowTime()
		}, 60000)
	})
	onHide(() => {
		clearInterval(state.timer)
	})
	onLoad(async () => {
		init()
		getInfo()
	})
</script>

<style scoped>
	.overlay {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background-color: rgba(0, 0, 0, 0.5);
		/* 半透明黑色 */
		z-index: 999;
		/* 确保遮罩在其他内容之上 */
		display: flex;
		justify-content: center;
		align-items: center;
	}

	/* .icon-calendar:before {
	  content: "\e953";
	} */
</style>