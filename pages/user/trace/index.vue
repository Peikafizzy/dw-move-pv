<template>
	<view class="">
		<!-- <up-navbar title="我的轨迹" placeholder>
				<template #left>
					<view class="u-nav-slot flex">
						<up-icon name="arrow-left" size="19" @click="back"></up-icon>
					</view>
				</template>
				<template #right>
					<view class="text-[#55aaff]" @click="toRecord">
						申诉记录
					</view>
				</template>
			</up-navbar> -->
		<view class="h-[50vh] overflow-hidden">
			<Map :position="state.position" />
		</view>
		<view class="">
			<view class="text-center my-[10px]">
				<text class=" font-bold text-[18px]">
					报警记录({{state.total}})
				</text>
				<text class="text-[#55aaff] absolute right-[16px]" @click="toRecord"
					v-if="userStore.userInfo.type=='5'">
					申诉记录
				</text>
			</view>
			<scroll-view class="h-[45vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
				<view class="p-[15px] m-[2px]" v-for="item in state.list" :key="item" @click="toApply(item)">
					<view class="mb-[10px]">
						{{item.alarmTime}}
					</view>
					<view class="flex justify-between">
						<view class="flex">
							<u-icon name="map-fill" color="blue"></u-icon>
							<text class="">
								{{item.address}}
							</text>
						</view>
						<view class="text-[#f00] bg-[#FFF5F4] rounded-[4px] p-[2px]">
							{{item.remark}}
						</view>
					</view>
				</view>
				<up-loadmore :status="state.loadStatus" />
			</scroll-view>
			<up-empty mode="data" text="暂无报警记录" v-else />
		</view>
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
	import Map from '../../map/index'
	import {
		useUserStore
	} from '@/stores/modules/user'
	import Empty from '@/components/Empty'
	const userStore = useUserStore()
	const state = reactive({
		list: [],
		pageNum: 1,
		total: 0,
		position: {},
		accountId: '',
		loadStatus: 'loadmore',
	})
	const back = () => {
		uni.navigateBack({
			delta: 1
		})
	}
	const toApply = (item) => {
		let event = item.alarmTime + item.remark
		uni.navigateTo({
			url: `/pages/user/trace/apply?id=${item.alarmRecordId}&event=${event}`
		})
	}
	const toRecord = () => {
		uni.navigateTo({
			url: '/pages/admin/appeal/index'
		})
	}
	const getList = async () => {
		state.loadStatus = 'loading'
		const {
			retCode,
			result
		} = await uni.Request.alarmListPage({
			pageSize: '6',
			accountId: state.accountId,
			pageNumber: state.pageNum,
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
	onLoad(async (e) => {
		if (userStore.userInfo.type == '3') {
			const res = await uni.Request.getLatestPosition({
				accountId: state.accountId,
			})
			if (res.retCode == '000') {
				state.position = res.result || {
					latitude: '24.48',
					longitude: '118.18',
				}
			}
		}
		state.accountId = e.id
		const {
			retCode,
			result
		} = await uni.Request.countAlarmNumber({
			accountId: state.accountId,
		})
		if (retCode == '000') {
			state.total = result
		}
		getList()
		if (userStore.userInfo.type == '3')
			uni.setNavigationBarTitle({
				title: '定位追踪'
			});
	})
</script>

<style lang="scss" scoped>
	:deep(.u-steps-item__content--column) {
		margin-top: 0px !important;
		padding-bottom: 16px !important;
	}
</style>