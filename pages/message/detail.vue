<template>
	<view class="">
		<view class="bg-white rounded-[10px] p-[15px] m-[10px]" v-for="item in 3" :key="item">
			<view class="">
				发生的恢复很快放到数据库和富士康的发挥快速导航反馈但是看见浩方疯狂的回复会计师大后方打卡时间规划
			</view>
			<view class="mt-[12px] text-[13px]">
				2024/11/22 12:22:22
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		onLoad
	} from '@dcloudio/uni-app'
	onLoad((e) => {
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