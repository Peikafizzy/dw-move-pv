<template>
	<view class="">
		<up-search placeholder="取保候审人姓名" v-model="state.appealName" maxlength="20" :showAction="false" class="pt-[10px] px-[10px]"
			v-if="userStore.userInfo.type=='3'" @search="onSearch"></up-search>
		<Empty text="暂无申诉记录" v-if="false" />
		<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view
				class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]"
				v-for="item in state.list" :key="item" @click="toDetail(item.appealRecordId)">
				<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
					:style="{color: state.colorObj[item.auditStatus],background:state.bgcolorObj[item.auditStatus]}">
					{{state.statusObj[item.auditStatus]}}
				</view>
				<view class="font-bold text-[18px] text-[#333]">
					{{item.appealName+'提交的'+state.appealTypeObj[item.appealType]}}
				</view>
				<view class="my-[16px] text-[14px]">
					<!-- item.appealTime+ -->
					{{item.appealEvent}}
				</view>
			</view>
			<up-loadmore :status="state.loadStatus" />
		</scroll-view>
		<Empty text="暂无申诉记录" v-else />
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
		appealName: '',
		list: [],
		pageNum: 1,
		loadStatus: 'loadmore',
		appealTypeObj: {
			0: 'App异常申诉',
			1: '进入禁止区域申诉'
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
	const toDetail = (id) => {
		uni.navigateTo({
			url: '/pages/admin/appeal/detail?id='+id
		})
	}
	const getList = async () => {
		state.loadStatus = 'loading'
		const {
			retCode,
			result
		} = await uni.Request.appealRecordListPage({
			pageSize: '6',
			appealName: state.appealName,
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
	const onSearch = () => {
		state.list = []
		state.pageNum = 1
		getList()
	}
	onShow(() => {
		onSearch()
		if (userStore.userInfo.type == '5')
			uni.setNavigationBarTitle({
				title: '申诉记录'
			});
	})
</script>

<style>
</style>