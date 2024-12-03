<template>
	<view class="flex flex-col">
		<view class="absolute h-[200px] w-full bg-[#00aaff] rounded-b-[24px]">
		</view>
		<view class="p-[16px]">
			<view class="flex items-center m-[10px]">
				<up-avatar :src="defaultImg" :size="60"></up-avatar>
				<view class="p-[10px] z-10">
					<view class="text-white py-[5px]">
						张三
					</view>
					<view class="text-[#ccc]">
						非羁押人员
					</view>
				</view>
			</view>
			<view
				class="bg-[#0055ff] text-white mt-[40px] mx-[10px] p-[10px] rounded-t-[10rpx] flex justify-between z-10 relative">
				<view class="">
					12:00
				</view>
				<view class="">
					11月13日 星期三
				</view>
			</view>
			<view
				class="bg-white rounded-[16px] p-[15px] border border-[#ccc] border-solid grid grid-cols-4 gap-3 z-10 relative">
				<view class="flex flex-col items-center" v-for="item in menuList" :key="item.name"
					@click="onJump(item.path)">
					<up-icon :name="item.icon" color="#2979ff" size="36"></up-icon>
					<text class="text-[13px]">{{item.name}}</text>
				</view>
			</view>
			<view class="mt-[10px] bg-white rounded-[16px] p-[15px] border border-[#ccc] border-solid text-center" v-if="userStore.userInfo.type=='1'">
				<image :src="codeImg" mode="" class="w-[250px] h-[250px]"></image>
			</view>
			<view class="my-[20px]" v-if="userStore.userInfo.type=='0'">
				<text class="ml-[10px]">待办审批</text> 
				<view class="text-[13px] bg-white rounded-[4px] border border-[#ccc] border-solid my-[10px] p-[10px]">
					<view class="">
					</view>
				</view>
			</view>
		</view>
		<!-- 视频 -->
		<view class="fixed right-[10px] bottom-[100px]">
			<u-icon name="question-circle-fill" size="36" @click="state.videoShow=true"></u-icon>
		</view>
		<view class="overlay" v-if="state.videoShow">
			<view class="relative font-bold">
				<u-icon name="close" class="absolute right-0 top-0 z-10" size="20" color="#fff"
					@click="state.videoShow=false"></u-icon>
				<video
					src="https://prod-streaming-video-msn-com.akamaized.net/a8c412fa-f696-4ff2-9c76-e8ed9cdffe0f/604a87fc-e7bc-463e-8d56-cde7e661d690.mp4"></video>
			</view>
		</view>
		<!-- 自定义tabbar -->
		<Tabbar :type="userStore.userInfo.type"></Tabbar>
	</view>
</template>

<script setup>
	import {
		computed,
		reactive
	} from 'vue';
	import {
		useUserStore
	} from '@/stores/modules/user'
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import Tabbar from '@/components/Tabbar';
	import codeImg from '@/static/image/green.png'
	import defaultImg from '@/static/image/defaultPeople.png'
	const userStore = useUserStore()
	const state = reactive({
		videoShow: false,
	})
	const menuList = computed(() => {
		console.log(userStore.userInfo.type);
		return [{
				icon: 'calendar',
				name: '每日签到',
				type: '0,1',
				path: '/pages/signIn/signIn'
			}, {
				icon: 'calendar',
				name: '请假申请',
				type: '0,1',
				path: '/pages/leave/index'
			}, {
				icon: 'calendar',
				name: '我的传唤',
				type: '0,1',
				path: '/pages/call/index'
			}, {
				icon: 'calendar',
				name: '我的抽查',
				type: '0,1',
				path: '/pages/check/index'
			}, {
				icon: 'calendar',
				name: '典型案例',
				type: '1',
				path: '/pages/user/case/index'
			}, {
				icon: 'calendar',
				name: '学习答题',
				type: '1',
				path: '/pages/user/learn/index'
			}, {
				icon: 'calendar',
				name: '法律法规',
				type: '1',
				path: '/pages/user/law/index'
			},
			{
				icon: 'calendar',
				name: '活动任务',
				type: '1',
				path: '/pages/user/activity/index'
			},
			{
				icon: 'calendar',
				name: '我的轨迹',
				type: '1',
				path: '/pages/user/trace/index'
			},
			{
				icon: 'calendar',
				name: '异常报告',
				type: '0',
				path: '/pages/admin/exceptionReport/index'
			},
			{
				icon: 'calendar',
				name: '同案接触告警',
				type: '0',
				path: '/pages/admin/touchWarn/index'
			},
			{
				icon: 'calendar',
				name: '申诉管理',
				type: '0',
				path: '/pages/admin/appeal/index'
			},
			{
				icon: 'calendar',
				name: '任务发布',
				type: '0',
				path: '/pages/admin/publish/index'
			},
		].filter(item=>item.type.includes(userStore.userInfo.type))
	})
	const onJump = (path) => {
		uni.navigateTo({
			url: path
		})
	}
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
</style>