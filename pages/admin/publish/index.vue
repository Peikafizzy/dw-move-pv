<template>
	<view class="flex flex-col">
		<up-search placeholder="请输入关键词" v-model="state.title" maxlength="20" :showAction="false" class="pt-[16px] px-[16px]" @search="onSearch"></up-search>
		<view class="pb-[50px]">
			<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view
				class="relative flex-1 text-[#666]  bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]"
				v-for="item in state.list" :key="item" @click="toDetail(item.taskId)">
				<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
					:style="{color: state.colorObj[item.taskStatus],background:state.bgcolorObj[item.taskStatus]}">
					{{state.statusObj[item.taskStatus]}}
				</view>
				<view class="font-bold text-[18px] text-[#333]">
					{{item.title}}
				</view>
				<view class="my-[10px]">
					{{item.publishTime}}
				</view>
				<view class="my-[5px]">
					发布人：{{item.publishName}} ({{item.job?'检察官':'民警'}})
				</view>
				<view class="my-[5px]">
					接收人：{{item.receiveName}}
				</view>
				<view class="my-[5px]">
					截止时间：{{item.deadline}}
				</view>
				<view class="">
					激励分额：<text class="bg-blue-600 text-white rounded-[4px] py-[2px] px-[4px]">{{item.score}}分</text>
				</view>
			</view>
			<up-loadmore :status="state.loadStatus" />
			</scroll-view>
			<Empty text="暂无活动任务" v-else />
		</view>
		<view class="fixed bottom-0 w-full ">
			<view class="px-[20px]">
				<up-button type="primary" text="新建任务" shape="square" @click="toPublish"></up-button>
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
	const state = reactive({
		title:'',
		list: [],
		pageNum: 1,
		loadStatus: 'loadmore',
		colorObj: {
			'0': '#ffaa00',
			'1': '#0055ff',
		},
		bgcolorObj: {
			'0': 'rgb(254,238,177)',
			'1': 'rgb(217,234,250)',
		},
		statusObj: {
			'0': '进行中',
			'1': '已结束',
		}
	})
	const toDetail = (id) =>{
		uni.navigateTo({
			url:'/pages/user/activity/detail?id='+id
		})
	}
	const toPublish = () =>{
		uni.navigateTo({
			url:'/pages/admin/publish/publish'
		})
	}
	const getList = async () => {
		state.loadStatus = 'loading'
		const {
			retCode,
			result
		} = await uni.Request.chargeTaskListPage({
			pageSize: '6',
			title:state.title,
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
	const onSearch =() =>{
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