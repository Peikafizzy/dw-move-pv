<template>
	<view class="">
		<view
			class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]"
			v-for="item in list" :key="item" @click="toDetail">
			<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
				:style="{color: state.colorObj[item.type],background:state.bgcolorObj[item.type]}">
				{{state.statusObj[item.type]}}
			</view>
			<view class="font-bold text-[18px] text-[#333]">
				{{item.name}}
			</view>
			<view class="my-[10px]">
				{{item.time}}
			</view>
			<view class="my-[5px]">
				发布人：{{item.admin}} (检察官)
			</view>
			<view class="my-[5px]">
				截止时间：{{item.time}}
			</view>
			<view class="">
				激励分额：<text class="bg-blue-600 text-white rounded-[4px] py-[2px] px-[4px]">5分</text> 
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	const list = ref([{
			name: '前往养老院进行志愿活动',
			time: '2024/11/22 11:11:11',
			duration: '7',
			admin:'陈正',
			type: '0'
		},
		{
			name: '前往养老院进行志愿活动',
			time: '2024/11/22 11:11:11',
			duration: '7',
			admin:'陈正',
			type: '1'
		},
		{
			name: '前往养老院进行志愿活动',
			time: '2024/11/22 11:11:11',
			duration: '7',
			admin:'陈正',
			type: '2'
		},
	])
	const state = reactive({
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
			'0': '进行中',
			'1': '已完成',
			'2': '未完成'
		}
	})
	const toDetail = () =>{
		uni.navigateTo({
			url:'/pages/user/activity/detail'
		})
	}
</script>

<style>
</style>