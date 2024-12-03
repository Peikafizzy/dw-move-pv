<template>
	<view class="">
		<view
			class="relative text-[#666] text-[13px] bg-white rounded-[4px] border border-[#ccc] border-solid m-[10px] p-[10px]"
			v-for="item in list" :key="item">
			<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
				:style="{color: state.colorObj[item.type],background:state.bgcolorObj[item.type]}">
				{{state.statusObj[item.type]}}
			</view>
			<view class="font-bold text-[16px] text-[#333]">
				{{item.name}}
			</view>
			<view class="my-[10px]">
				{{item.time}}
			</view>
			<view class="my-[5px]">
				开始时间：{{item.time}}
			</view>
			<view class="my-[5px]">
				结束时间：{{item.time}}
			</view>
			<view class="">
				时长：{{item.duration}}小时
			</view>
		</view>
		<view class="fixed bottom-[50px] w-full mx-[10px]">
			<up-button type="primary" text="请假申请" shape="square"></up-button>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	const list = ref([{
			name: '符合东方世界对方',
			time: '2024/11/22 11:11:11',
			duration: '7',
			type: '0'
		},
		{
			name: '符合东方世界对方',
			time: '2024/11/22 11:11:11',
			duration: '7',
			type: '1'
		},
		{
			name: '符合东方世界对方',
			time: '2024/11/22 11:11:11',
			duration: '7',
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
			'0': '待处理',
			'1': '已同意',
			'2': '已拒绝'
		}
	})
</script>

<style>
</style>