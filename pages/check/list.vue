<template>
	<view class="">
		<up-navbar title="我的抽查" placeholder>
			<template #left>
				<view class="u-nav-slot flex">
					<up-icon name="arrow-left" size="19" @click="back"></up-icon>
				</view>
			</template>
			<template #right>
				<view class="text-[#55aaff]" @click="toRecord">
					抽查记录
				</view>
			</template>
		</up-navbar>
		<view>
			<up-search placeholder="取保候审人姓名" v-model="keyword" :showAction="false"
				class="pt-[10px] px-[10px]"></up-search>
			<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
				<view
					class="relative text-[#666]  bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] pb-[24px] flex items-center"
					v-for="item in list" :key="item" @click="toDeal">
					<image src="@/static/image/1.png" mode="" class="w-[72px] h-[72px] rounded-[4px] mr-[10px]"></image>
					<view class="flex-1">
						<view>
							<text class="font-bold text-[18px] text-[#333]">{{item.name}}</text>
							<text> (罪名)</text>
						</view>
						<view class="my-[10px]">
							上次抽查时间：{{item.time}}
						</view>
						<view class="my-[10px]">
							共进行5次抽查，2次异常
						</view>
						<view class="">
							<view class="absolute right-[10px] bottom-[10px]"
								:style="{color: state.colorObj[item.type]}">
								{{state.scoreObj[item.type]}}
							</view>
						</view>
					</view>
				</view>
				<up-loadmore :status="state.loadStatus" />
			</scroll-view>
			<Empty text="暂无请假记录" v-else />
		</view>
		<up-modal :show="state.show" title="是否开始抽查" @cancel="state.show=false" :showCancelButton="true" content=''
			@confirm="onStart"></up-modal>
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
	const keyword = ref('')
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
			'1': '已处理',
			'2': '已超时'
		},
		scoreObj: {
			'1': '开始抽查',
			'2': '结束抽查'
		},
		show: false
	})
	const back = () => {
		uni.navigateBack({
			delta: 1
		})
	}
	const toDeal = () => {
		// state.show =true
		uni.navigateTo({
			url: '/pages/check/finish'
		})
	}
	const onStart = () => {
		state.show = false
	}
	const getList = async () => {
		state.loadStatus = 'loading'
		let api = {
			'3': uni.Request.listCallRecordPage,
			'5': uni.Request.checkListPage
		}
		const {
			retCode,
			result
		} = await api[userStore.userInfo.type]({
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
	const toRecord = () => {
		getList()
		uni.navigateTo({
			url: '/pages/check/index'
		})
	}
</script>

<style>
</style>