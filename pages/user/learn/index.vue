<template>
	<view class="">
		<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view class="m-[2px] p-[10px] bg-white u-border-bottom flex items-center" v-for="(item,index) in state.list"
				:key="item.answerId" @click="toDetail(item)">
				<view class="flex-1 pr-[10px]">
					<view class="u-line-2 mb-[10px] font-bold">
						{{item.title}}
					</view>
					<view class="text-[13px] text-[#999]">
						{{item.publishUnitName}}
					</view>
					<view class="text-[13px] text-[#999] flex justify-between">
						<view class="">
							{{item.publishTime}}
						</view>
						<text v-if="!item.responseStatus">未作答</text>
						<text v-else class="text-[#0055ff]">已作答 </text>
					</view>
				</view>
				<img :src="state.fullUrl(item)"  class="w-[100px] h-[80px] rounded-[8px]"></img>
			</view>
			<up-loadmore :status="state.loadStatus" />
		</scroll-view>
		<Empty text="暂无答题" v-else />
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
	import defaultImg from '@/static/image/default.jpg'
	import Empty from '@/components/Empty'
	const state = reactive({
		list: [],
		pageNum: 1,
		loadStatus: 'loadmore',
		fullUrl(item){
			if(item.coverPath)
			return uni.BASE_FILE_URL +item.coverPath
			else return defaultImg
		}
	})
	const toDetail = (item) => {
		if (item.responseStatus)
			uni.navigateTo({
				url: '/pages/user/learn/result?id=' + item.answerId
			})
		else
			uni.navigateTo({
				url: '/pages/user/learn/answer?id=' + item.answerId
			})
	}
	const getList = async () => {
		state.loadStatus = 'loading'
		const {
			retCode,
			result
		} = await uni.Request.answerListPage({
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