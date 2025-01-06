<template>
	<view class="">
		<view class="flex items-center">
			<up-search placeholder="取保候审人姓名" v-model="state.nickName" maxlength="20" :showAction="false" class="pt-[10px] px-[10px]"
				@search="onSearch"></up-search>
			<up-icon name="scan" size="30" @click="state.toScan"></up-icon>
		</view>

		<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view
				class="relative text-[#666] bg-white rounded-[4px] border border-[#ccc] border-solid m-[10px] p-[10px] flex items-center"
				v-for="item in state.list" :key="item" @click="state.toArchives(item.accountId)">
				<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
					:style="{color: state.colorObj[item.superviseStatus],background:state.bgcolorObj[item.superviseStatus]}">
					{{state.statusObj[item.superviseStatus]}}
				</view>
				<!-- <image src="@/static/image/1.png" mode="" class="w-[72px] h-[72px] rounded-[4px] mr-[10px]"></image> -->
				<up-avatar :src="uni.BASE_FILE_URL+item.avatar" :size="72" shape="square" class="mr-[10px]"></up-avatar>
				<view class="">
					<view>
						<text class="font-bold text-[16px] text-[#333]">{{item.nickName}}</text>
					</view>
					<view class="my-[10px]">
						{{item.accusationStr}}
					</view>
					<view class="my-[5px]">
						{{item.userPhone}}
					</view>
				</view>
				<view class="flex gap-10 absolute right-[10px] bottom-[10px]">
					<view class="" @click.stop="state.toTrace(item.accountId)">
						<up-icon name="../../static/icon/local.png" size="24"></up-icon>
					</view>
					<view class="" @click.stop="state.toCode(item.accountId)">
						<up-icon name="../../static/icon/qrcode.png" size="24"></up-icon>
					</view>
				</view>
			</view>
			<up-loadmore :status="state.loadStatus" />
		</scroll-view>
		<Empty text="暂无管控列表" v-else />
		<Tabbar :type="userStore.userInfo.type"></Tabbar>
	</view>
</template>

<script setup>
	import {
		ref,
		reactive
	} from 'vue';
	import Tabbar from '@/components/Tabbar';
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
		pageNum: 1,
		nickName: '',
		loadStatus: 'loadmore',
		colorObj: {
			'0': '#ffaa00',
			'2': '#0055ff',
			'1': '#f00'
		},
		bgcolorObj: {
			'0': 'rgb(254,238,177)',
			'2': 'rgb(217,234,250)',
			'1': 'rgb(247,163,163)'
		},
		statusObj: {
			'0': '未开始监管',
			'2': '监管结束',
			'1': '监管中'
		},
		toArchives(id) {
			uni.navigateTo({
				url: '/pages/control/archives?id=' + id
			})
		},
		toTrace(id) {
			uni.navigateTo({
				url: '/pages/user/trace/index?id=' + id
			})
		},
		toCode(id) {
			uni.navigateTo({
				url: '/pages/control/qrcode?id=' + id
			})
		},
		toScan() {
			uni.scanCode({
				success: async function(res) {
					console.log('条码类型：', res.result);
					const {
						retCode,
						retMessage
					} = await uni.Request.scanCodeBind({
						accountId: res.result
					})
					if (retCode == '000')
						uni.showToast({
							icon: 'none',
							title: retMessage
						})
				}
			});
		}
	})
	const getList = async () => {
		state.loadStatus = 'loading'
		const {
			retCode,
			result
		} = await uni.Request.listNonCustodialAccountPage({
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
		onSearch()
	})
</script>

<style>
</style>