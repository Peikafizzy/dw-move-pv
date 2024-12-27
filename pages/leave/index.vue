<template>
	<view class="overflow-hidden">
		<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view>
				<view
					class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]"
					v-for="item in state.list" :key="item" @click="toDetail(item.leaveAuditRecordId)">
					<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
						:style="{color: state.colorObj[item.auditStatus],background:state.bgcolorObj[item.auditStatus]}">
						{{state.statusObj[item.auditStatus]}}
					</view>
					<view class="font-bold text-[18px] text-[#333]">
						{{`${item.applyName}提交的${state.appTypeObj[item.applyType]}请假`}}
					</view>
					<view class="my-[10px]">
						{{item.applyTime}}
					</view>
					<view class="my-[5px]">
						开始时间：{{item.leaveStartTime}}
					</view>
					<view class="my-[5px]">
						结束时间：{{item.leaveEndTime}}
					</view>
					<view class="my-[5px]">
						时长：{{item.duration}}小时
					</view>
					<view class="text-[#ffaa00]" v-if="userStore.userInfo.type =='5'&&item.auditStatus=='0'">
						{{item.auditName}}处理中
					</view>
				</view>
				<up-loadmore :status="state.loadStatus" />
			</view>
		</scroll-view>
		<Empty text="暂无请假记录" v-else />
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
		onShow
	} from '@dcloudio/uni-app'
	import Empty from '@/components/Empty'
	const userStore = useUserStore()
	const state = reactive({
		list: [],
		pageNum:1,
		loadStatus: 'loadmore',
		appTypeObj: {
			0: '离开限制区域'
		},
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
	const toDetail = (id) => {
		uni.navigateTo({
			url: '/pages/leave/detail?id='+id
		})
	}
	const getList = async () => {
		state.loadStatus = 'loading'
		let api = {
			'3': uni.Request.leaveListRecordPage,
			'5': uni.Request.leaveListPage
		}
		const {
			retCode,
			result
		} = await api[userStore.userInfo.type]({
			pageSize: '6',
			pageNumber: state.pageNum
		})
		if (retCode == '000') {
			console.log(11,result);
			state.loadStatus = 'loadmore'
			if (result && result.records.length) {
				state.list.push(...result.records)
			} else {
				state.loadStatus = 'nomore'
			}
			console.log(state.list);
		}
	}
	const scrolltolower = () => {
		if (state.loadStatus !== 'loadmore') return
		state.pageNum += 1
		getList()
	}
	onShow(() => {
		state.list=[]
		state.pageNum=1
		getList()
		if (userStore.userInfo.type == '3')
			uni.setNavigationBarTitle({
				title: '审批记录'
			});
	})
</script>

<style>
</style>