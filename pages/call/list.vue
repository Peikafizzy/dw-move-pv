<template>
	<view class="">
		<up-navbar title="我的传唤" ref="navRef" placeholder>
			<template #left>
				<view class="u-nav-slot flex">
					<up-icon name="arrow-left" size="19" @click="back"></up-icon>
				</view>
			</template>
			<template #right>
				<view class="text-[#55aaff]" @click="toRecord">
					传唤记录
				</view>
			</template>
		</up-navbar>
		<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view class="pb-[50px]">
				<view
					class="relative text-[#666]  bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] flex items-center"
					v-for="item in state.list" :key="item" @click="toDetail(item.callRecordId)">
					<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
						:style="{color: state.colorObj[item.callStatus],background:state.bgcolorObj[item.callStatus]}">
						{{state.statusObj[item.callStatus]}}
					</view>
					<view class="">
						<view class="font-bold text-[18px] text-[#333]">
							传唤 {{item.nickName}}
						</view>
						<view class="my-[10px]">
							{{item.createTime}}
						</view>
						<view class="my-[10px]">
							发起人：{{item.callName+(item.job?' (检察官)':' (民警)')}}
						</view>
						<view class="my-[10px]">
							传唤时间：{{item.callTime}}
						</view>

						<view class="my-[10px]">
							传唤地点：{{item.address}}
						</view>
					</view>
				</view>
				<up-loadmore :status="state.loadStatus" />
			</view>
		</scroll-view>
		<Empty text="暂无传唤记录" v-else />
		<view class="fixed bottom-0 w-full ">
			<view class="px-[20px]">
				<up-button type="primary" text="发起传唤" shape="square" @click="toAdd"></up-button>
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
		onShow
	} from '@dcloudio/uni-app'
	import Empty from '@/components/Empty'
	const navRef = ref('')
	const toAdd = () => {
		uni.navigateTo({
			url: '/pages/call/add'
		})
	}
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
			'1': '已接受',
			'2': '已拒绝'
		}
	})
	const back = () => {
		uni.navigateBack({
			delta: 1
		})
	}
	const getList = async () => {
		state.loadStatus = 'loading'
		const {
			retCode,
			result
		} = await uni.Request.callListPendingPage({
			pageSize: '6',
			pageNumber: state.pageNum
		})
		if (retCode == '000') {
			state.loadStatus = 'loadmore'
			if (result && result.records.length) {
				state.list.push(...result.records)
			} else {
				state.loadStatus = 'nomore'
			}
		}
	}
	const scrolltolower = () => {
		if (state.loadStatus !== 'loadmore') return
		state.pageNum += 1
		getList()
	}
	const toDetail = (id) => {
		uni.navigateTo({
			url: '/pages/call/detail?id='+id
		})
	}
	const toRecord = () => {
		uni.navigateTo({
			url: '/pages/call/index'
		})

	}

	onShow(() => {
		state.list = []
		state.pageNum = 1
		getList()
		// setTimeout(() => {
		// }, 500)
	})
</script>

<style>
</style>