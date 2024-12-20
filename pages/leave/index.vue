<template>
	<view class="overflow-hidden">
		<scroll-view class="h-[450px]" scroll-y @scrolltolower="scrolltolower">
			<view>
				<view
					class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]"
					v-for="item in list" :key="item" @click="toDetail">
					<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
						:style="{color: state.colorObj[item.type],background:state.bgcolorObj[item.type]}">
						{{state.statusObj[item.type]}}
					</view>
					<view class="font-bold text-[18px] text-[#333]">
						{{item.name}}
					</view>
					<view class="my-[10px]">
						{{item.time}}
					</view>
					<view class="my-[5px]">
						开始时间：{{item.time}}
					</view>
					<view class="my-[5px]">
						结束时间：{{item.time}}
					</view>
					<view class="my-[5px]">
						时长：{{item.duration}}小时
					</view>
					<view class="text-[#ffaa00]" v-if="userStore.userInfo.type =='5'&&item.type=='0'">
						余飞处理中
					</view>
				</view>
			</view>
		</scroll-view>
		<view class="fixed bottom-0 w-full" v-if="userStore.userInfo.type=='5'">
			<view class="px-[20px]">
				<up-button type="primary" text="请假申请" shape="square" @click="toApply"></up-button>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import {
		useUserStore
	} from '@/stores/modules/user'
	import {
		onLoad
	} from '@dcloudio/uni-app'
	const userStore = useUserStore()
	const list = ref([{
			name: '张三提交的离开限制区域请假',
			time: '2024/11/22 11:11:11',
			duration: '7',
			type: '0'
		},
		// {
		// 	name: '张三提交的离开限制区域请假',
		// 	time: '2024/11/22 11:11:11',
		// 	duration: '7',
		// 	type: '1'
		// },
		{
			name: '张三提交的离开限制区域请假',
			time: '2024/11/22 11:11:11',
			duration: '7',
			type: '2'
		},
	])
	const state = reactive({
		colorObj: {
			'0': '#ffaa00',
			'1': '#0055ff',
			'2': '#f00'
		},
		bgcolorObj: {
			'0': 'rgb(254,238,177)',
			'1': 'rgb(217,234,250)',
			'2': 'rgb(247,163,163)'
		},
		statusObj: {
			'0': '待处理',
			'1': '已同意',
			'2': '已拒绝'
		}
	})
	const toApply = () => {
		uni.navigateTo({
			url: '/pages/leave/apply'
		})
	}
	const toDetail = () => {
		uni.navigateTo({
			url: '/pages/leave/detail'
		})
	}
	const scrolltolower = () => {
		console.log('滚动');
	}
	const init = async () => {
		await uni.Request.leaveListPage()
	}
	onLoad(() => {
		init()
		if (userStore.userInfo.type == '3')
			uni.setNavigationBarTitle({
				title: '审批记录'
			});
	})
</script>

<style>
</style>