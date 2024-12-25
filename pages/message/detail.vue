<template>
	<view class="">
		<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
		<view class="bg-white rounded-[10px] p-[15px] m-[10px]" v-for="item in state.list" :key="item">
			<view class="">
				{{item.messageContent}}
			</view>
			<view class="mt-[12px] text-[13px]">
				{{item.createTime}}
			</view>
		</view>
		<up-loadmore :status="state.loadStatus" />
		</scroll-view>
		<Empty text="暂无消息记录" v-else />
	</view>
</template>

<script setup>
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import { reactive } from 'vue';
	import Empty from '@/components/Empty'
	const state = reactive({
		list: [],
		pageNum: 1,
		messageType:'0',
		loadStatus: 'loadmore',
	})
	const getList = async () => {
		state.loadStatus = 'loading'
		const {
			retCode,
			result
		} = await uni.Request.listMessageByType({
			pageSize: '8',
			messageType:state.messageType,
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

	onLoad((e) => {
		state.messageType = e.type
		getList()
		let title = {
			'0': '告警消息',
			'1': '提醒消息',
			'2': '系统消息'
		}
		uni.setNavigationBarTitle({
			title: title[e.type]
		});
	})
</script>

<style>
</style>