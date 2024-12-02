<template>
	<view class="flex flex-col">
		<view class="absolute h-[200px] w-full bg-[#00aaff] rounded-b-[24px]">
		</view>
		<view class="p-[16px]">
			<view class="flex items-center m-[10px]">
				<up-avatar :src="defaultImg" :size="60"></up-avatar>
				<view class="p-[10px] z-10">
					<view class="text-white py-[5px]">
						张三
					</view>
					<view class="text-[#ccc]">
						非羁押人员
					</view>
				</view>
			</view>
			<view class="bg-[#0055ff] text-white mt-[40px] mx-[10px] p-[10px] rounded-t-[10rpx] flex justify-between z-10 relative">
				<view class="">
					12:00
				</view>
				<view class="">
					11月13日 星期三
				</view>
			</view>
			<view class="bg-white rounded-[16px] p-[15px] border border-[#ccc] border-solid grid grid-cols-4 gap-3 z-10 relative">
				<view class="flex flex-col items-center" v-for="item in state.menuList" :key="item.name">
					<up-icon :name="item.icon" color="#2979ff" size="36"></up-icon>
					<text class="text-[13px]">{{item.name}}</text>
				</view>
			</view>
			<view class="mt-[10px] bg-white rounded-[16px] p-[15px] border border-[#ccc] border-solid text-center">
				<image :src="codeImg" mode="" class="w-[250px] h-[250px]"></image>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive
	} from 'vue';
	import codeImg from '@/static/image/code.jpg'
	import defaultImg from '@/static/image/defaultPeople.png'
	const state = reactive({
		menuList: [{
				icon: 'calendar',
				name: '每日签到'
			}, {
				icon: 'calendar',
				name: '请假申请'
			}, {
				icon: 'calendar',
				name: '我的传唤'
			}, {
				icon: 'calendar',
				name: '我的抽查'
			}, {
				icon: 'calendar',
				name: '典型案例'
			}, {
				icon: 'calendar',
				name: '学习答题'
			}, {
				icon: 'calendar',
				name: '法律法规'
			},
			{
				icon: 'calendar',
				name: '活动任务'
			},
			{
				icon: 'calendar',
				name: '我的轨迹'
			},
			{
				icon: 'calendar',
				name: '异常报告'
			},
			{
				icon: 'calendar',
				name: '同案接触告警'
			},
			{
				icon: 'calendar',
				name: '申诉管理'
			},
			{
				icon: 'calendar',
				name: '任务发布'
			},
		]
	})
</script>

<style>
</style>