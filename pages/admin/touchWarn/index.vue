<template>
	<view class="">
		<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view
				class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] flex"
				v-for="item in state.list" :key="item" @click="toMap(item)">
				<view class="mr-[12px] relative w-[80px]">
					<!-- <image src="@/static/image/1.png" mode="" class="w-[50px] h-[50px] rounded-[25px] absolute"
						:style="{left: `${index*20}px`}" v-for="(item,index) in 2"></image> -->
					<up-avatar :src="state.getUrl(item)[index]" :size="50" shape="circle" class="absolute" :style="{left: `${index*20}px`}" v-for="(subItem,index) in 2" :key="index"></up-avatar>
				</view>
				<view class="flex-1">
					<view>
						<text class="font-bold text-[18px] text-[#333]">{{item.firstUserName+'、'+item.secondUserName}}</text>
					</view>
					<view class="my-[10px]">
						{{item.alarmTime}}
					</view>
					<view class="my-[5px]">
						地点：{{item.address}}
					</view>
					<view class="my-[5px]">
						时间：{{item.touchStartTime+'-'+item.touchEndTime}}
					</view>
					<view class="my-[5px]">
						时长：{{item.touchDuration}}
					</view>
				</view>
			</view>
			<up-loadmore :status="state.loadStatus" />
		</scroll-view>
		<Empty text="暂无同案接触告警" v-else />
	</view>
</template>

<script setup>
	import {
		ref,
		reactive
	} from 'vue';
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import Empty from '@/components/Empty'
	const state = reactive({
		list: [],
		pageNum: 1,
		nickName:'',
		loadStatus: 'loadmore',
		getUrl(item){
			return [uni.BASE_FILE_URL+item.firstUserAvatar,uni.BASE_FILE_URL+item.secondUserAvatar]
		}
	})
	const getList = async () => {
		state.loadStatus = 'loading'
		const {
			retCode,
			result
		} = await uni.Request.touchAlarmListPage({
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
			console.log(state.list);
		}
	}
	const onSearch = ()=>{
		state.list = []
		state.pageNum = 1
		getList()
	}
	const scrolltolower = () => {
		if (state.loadStatus !== 'loadmore') return
		state.pageNum += 1
		getList()
	}
	const toMap = (item) => {
		uni.navigateTo({
			url: '/pages/map/index?type=2&id='+item.accompliceTouchAlarmId
		})
	}
	onLoad(() => {
		getList()
	})

</script>

<style>
</style>