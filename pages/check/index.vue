<template>
	<view class="">
		<up-search placeholder="取保候审人姓名" v-model="state.nickName" maxlength="20" :showAction="false" class="pt-[10px] px-[10px]"
			v-if="userStore.userInfo.type=='3'" @search="onSearch()"></up-search>
		<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view
				class="relative text-[#666] bg-white rounded-[4px] border border-[#ccc] border-solid m-[16px] p-[16px] flex items-center"
				v-for="item in state.list" :key="item" @click="toDetail(item)">
				<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
					v-if="userStore.userInfo.type == '5'"
					:style="{color: state.colorObj[item.responseStatus],background:state.bgcolorObj[item.responseStatus]}">
					{{state.statusObj[item.responseStatus]}}
				</view>
				<!-- <image src="@/static/image/1.png" mode="" class="w-[72px] h-[72px] rounded-[4px] mr-[10px]"></image> -->
				<up-avatar :src="uni.BASE_FILE_URL+item.avatar" :size="72" shape="square" class="mr-[10px]"></up-avatar>
				<view class="flex-1">
					<view class="font-bold text-[18px] text-[#333]"
						v-if="!item.spotCheckType&&userStore.userInfo.type=='5'">
						系统随机抽查
					</view>
					<view v-else>
						<text class="font-bold text-[18px] text-[#333]">{{item.spotCheckName||item.nickName}}</text>
						<text v-if="userStore.userInfo.type=='5'"> ({{item.job ?'检察官':'民警'}})</text>
						<text v-else> ({{item.accusationTypeStr}})</text>
					</view>

					<view class="my-[10px]">
						抽查时间：{{item.spotCheckStartTime}}
					</view>
					<view class="">
						<view class="text-right text-[#f00]" v-if="item.responseStatus=='0'">
							<text>{{state.handleTime(item)}}</text>
						</view>
						<view class="text-right" :style="{color: state.bcolorObj[item.spotCheckResult]}" v-else>
							{{state.handleText(item)}}
						</view>

					</view>
				</view>
			</view>
			<up-loadmore :status="state.loadStatus" />
		</scroll-view>
		<Empty text="暂无抽查记录" v-else />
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
	import dayjs from 'dayjs';
	const userStore = useUserStore()
	const keyword = ref('')
	import Empty from '@/components/Empty'
	const toDetail = (item) => {
		if (item.responseStatus != '0')
			uni.navigateTo({
				url: '/pages/check/detail?id=' + item.spotCheckRecordId
			})
		else {
			uni.navigateTo({
				url: '/pages/map/index?type=1&id=' + item.spotCheckRecordId
			})
		}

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
		bcolorObj: {
			'0': '#f00',
			'1': '#0055ff',
			'2': '#f00',
			'3': '#ffaa00',
		},
		bgcolorObj: {
			'0': 'rgb(254,238,177)',
			'1': 'rgb(217,234,250)',
			'2': 'rgb(247,163,163)'
		},
		statusObj: {
			'0': '待处理',
			'1': '已处理',
			'2': '已超时'
		},
		scoreObj: {
			0: '异常',
			1: '正常',
			2: '超时',
			3: '未评价'
		},
		handleText(item) {
			if (item.spotCheckResult == '1')
				return `${state.scoreObj[item.spotCheckResult]}+${item.score}分`
			else if (item.spotCheckResult == '3')
				return state.scoreObj[item.spotCheckResult]
			else
				return `${state.scoreObj[item.spotCheckResult]}${item.score}分`
		},
		handleTime(item) {
			let checkTime = dayjs(item.spotCheckStartTime).add(30, 'minute')
			return checkTime.diff(dayjs(), 'minute') + '分后超时'
		}
	})
	const getList = async () => {
		state.loadStatus = 'loading'
		let api = {
			'3': uni.Request.listSpotCheckRecordPage,
			'5': uni.Request.checkListPage
		}
		const {
			retCode,
			result
		} = await api[userStore.userInfo.type]({
			pageSize: '6',
			nickName: state.nickName,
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
		state.list = []
		state.pageNum = 1
		getList()
		if (userStore.userInfo.type == '3')
			uni.setNavigationBarTitle({
				title: '抽查记录'
			});
	})
</script>

<style>
</style>