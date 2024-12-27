<template>
	<view class="">
		<up-navbar title="待处理请假" placeholder>
			<template #left>
				<view class="u-nav-slot flex">
					<up-icon name="arrow-left" size="19" @click="back"></up-icon>
				</view>
			</template>
			<template #right>
				<view class="text-[#55aaff]" @click="toRecord">
					审批记录
				</view>
			</template>
		</up-navbar>
		<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view>
				<view
					class="relative text-[#666]  bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]"
					v-for="item in state.list" :key="item" @click="toDetail(item.leaveAuditRecordId)">
					<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
						:style="{color: state.colorObj[item.auditStatus],background:state.bgcolorObj[item.auditStatus]}">
						{{state.statusObj[item.auditStatus]}}
					</view>
					<view class="font-bold text-[18px] text-[#333]">
						{{item.applyName}}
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
				</view>
				<up-loadmore :status="state.loadStatus" />
			</view>
		</scroll-view>
		<Empty text="暂无请假记录" v-else />
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import Empty from '@/components/Empty'
	const state = reactive({
		list: [],
		pageNum: 1,
		loadStatus: 'loadmore',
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
	const back = () => {
		uni.navigateBack({
			delta: 1
		})
	}
	const toRecord = () => {
		uni.navigateTo({
			url: '/pages/leave/index'
		})
	}
	const toDetail = (id) =>{
		uni.navigateTo({
			url: '/pages/leave/detail?type=1&id='+id
		})
	}
	const getList = async () => {
		state.loadStatus = 'loading'
		const {
			retCode,
			result
		} = await uni.Request.leaveListPendingPage({
			pageSize: '6',
			pageNumber: state.pageNum
		})
		if (retCode == '000') {
			console.log(11, result);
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
	onLoad(() => {
		getList()
	})
</script>

<style>
</style>