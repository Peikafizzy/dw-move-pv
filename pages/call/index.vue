<template>
	<view class="overflow-hidden">
		<up-search placeholder="取保候审人姓名" v-model="keyword" :showAction="false" class="pt-[10px] px-[10px]"
			v-if="userStore.userInfo.type=='3'"></up-search>
		<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view
				class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] flex items-center"
				v-for="item in state.list" :key="item" @click="toDetail(item.callRecordId)">
				<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
					:style="{color: state.colorObj[item.callStatus],background:state.bgcolorObj[item.callStatus]}">
					{{state.statusObj[item.callStatus]}}
				</view>
				<image src="@/static/image/1.png" mode="" class="w-[72px] h-[72px] rounded-[4px] mr-[10px]"></image>
				<view class="flex-1">
					<view v-if="userStore.userInfo.type=='5'">
						<text class="font-bold text-[18px] text-[#333]">{{item.callName}}</text>
						<text> ({{item.job?'检察官':'民警'}})</text>
					</view>
					<template v-if="userStore.userInfo.type=='3'">
						<view class="font-bold text-[18px] text-[#333]">
							传唤 {{item.callName}}
						</view>
						<view class="my-[10px]">
							{{item.createTime}}
						</view>
						<view class="my-[10px]">
							发起人：{{item.nickName}}
						</view>
					</template>
					<view class="my-[10px]">
						传唤时间：{{item.callTime}}
					</view>

					<view class="my-[10px]">
						传唤地点：{{item.address}}
					</view>
					<view class="text-right" :style="{color: state.colorObj[item.callStatus]}"
						v-if="userStore.userInfo.type=='3'" @click.stop="toEvaluate">
						未评价
					</view>
				</view>
			</view>
			<up-loadmore :status="state.loadStatus" />
		</scroll-view>
		<Empty text="暂无传唤记录" v-else />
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
	import {
		useUserStore
	} from '@/stores/modules/user'
	import Empty from '@/components/Empty'
	const userStore = useUserStore()
	const keyword = ref('')
	const state = reactive({
		list: [],
		pageNum: 1,
		loadStatus: 'loadmore',
		jobObj: {
			0: '民警',
			1: '检察官'
		},
		colorObj: {
			'0': '#ffaa00',
			'1': '#0055ff',
			'2': '#f00',
			'3': '#999'
		},
		bgcolorObj: {
			'0': 'rgb(254,238,177)',
			'1': 'rgb(217,234,250)',
			'2': 'rgb(247,163,163)',
			'3': 'rgb(204, 204, 204)'
		},
		statusObj: {
			'0': '待处理',
			'1': '已接受',
			'2': '已拒绝',
			'3': '未响应'
		}
	})
	const toDetail = (id) => {
		uni.navigateTo({
			url: '/pages/call/detail?id='+id
		})
	}
	const getList = async () => {
		state.loadStatus = 'loading'
		let api = {
			'3': uni.Request.listCallRecordPage,
			'5': uni.Request.callListPage
		}
		const {
			retCode,
			result
		} = await api[userStore.userInfo.type]({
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
	const toEvaluate = () => {
		uni.navigateTo({
			url: '/pages/call/evaluate'
		})
	}
	onShow(() => {
		state.list = []
		state.pageNum = 1
		getList()
		if (userStore.userInfo.type == '3')
			uni.setNavigationBarTitle({
				title: '传唤记录'
			});
	})
</script>

<style>
</style>