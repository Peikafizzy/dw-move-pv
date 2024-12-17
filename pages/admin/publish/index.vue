<template>
	<view class="flex flex-col">
		<up-search placeholder="请输入关键词" v-model="keyword" :showAction="false" class="pt-[16px] px-[16px]"></up-search>
		<Empty text="暂无活动任务" v-if="false" />
		<view class="pb-[50px]">
			<view
				class="relative flex-1 text-[#666]  bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]"
				v-for="item in list" :key="item" @click="toDetail()">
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
					接收人：张三、李四
				</view>
				<view class="my-[5px]">
					截止时间：{{item.time}}
				</view>
				<view class="">
					激励分额：<text class="bg-blue-600 text-white rounded-[4px] py-[2px] px-[4px]">5分</text>
				</view>
			</view>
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
	const list = ref([{
			name: '前往养老院进行志愿活动',
			time: '2024/11/22 11:11:11',
			duration: '7',
			admin: '陈正',
			type: '0'
		},
		{
			name: '前往养老院进行志愿活动',
			time: '2024/11/22 11:11:11',
			duration: '7',
			admin: '陈正',
			type: '1'
		},
		{
			name: '前往养老院进行志愿活动',
			time: '2024/11/22 11:11:11',
			duration: '7',
			admin: '陈正',
			type: '1'
		},
		{
			name: '前往养老院进行志愿活动',
			time: '2024/11/22 11:11:11',
			duration: '7',
			admin: '陈正',
			type: '1'
		},
		{
			name: '前往养老院进行志愿活动',
			time: '2024/11/22 11:11:11',
			duration: '7',
			admin: '陈正',
			type: '1'
		},
	])
	const state = reactive({
		colorObj: {
			'0': '#0055ff',
			'1': '#f00'
		},
		bgcolorObj: {
			'0': 'rgb(217,234,250)',
			'1': 'rgb(247,163,163)'
		},
		statusObj: {
			'0': '进行中',
			'1': '已结束',
		}
	})
	const toDetail = () =>{
		uni.navigateTo({
			url:'/pages/user/activity/detail'
		})
	}
	const toPublish = () =>{
		uni.navigateTo({
			url:'/pages/admin/publish/publish'
		})
	}
	const keyword = ref('')
</script>

<style>
</style>