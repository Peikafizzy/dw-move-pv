<template>
	<view class="">
		<view class="m-[10px] rounded-[16px] border border-[#ccc] border-solid flex items-center px-[10px] py-[4px] shadow-black shadow" v-for="item in list"
			:key="item.type" @click="toDetail(item)">
			<view class="w-[80px] h-[80px] flex justify-center items-center rounded-[8px]" :class="iconClassObj[item.type]">
				<u-icon :name="iconObj[item.type]" color="#fff" size="36"></u-icon>
			</view>
			<view class="w-[78vw] pl-[10px]">
				<view class="flex justify-between items-center mb-[10px]">
					<view class="text-[18px] font-bold">
						{{item.name}}
					</view>
					<view class="text-[13px] text-[#999]">
						2024/11/12 12:33
					</view>
				</view>
				<view class="up-line-1">
					这是最新消息这是最新消息这是最新消息这是最新消息这是最新消息这是最新消息这是最新消息
				</view>
			</view>
		</view>
		<Tabbar :type="userStore.userInfo.type"></Tabbar>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue';
	import Tabbar from '@/components/Tabbar';
	import {
		useUserStore
	} from '@/stores/modules/user'
	const userStore = useUserStore()
	const iconObj = ref({
		'0': 'warning-fill',
		'1': 'email-fill',
		'2': 'setting-fill'
	})
	const iconClassObj = ref({
		'0': 'bg-[#f00]',
		'1': 'bg-[#ffaa00]',
		'2': 'bg-[#00aaff]'
	})
	const list = ref([{
			name: '告警消息',
			type: '0'
		},
		{
			name: '提醒通知',
			type: '1'
		},
		{
			name: '系统消息',
			type: '2'
		},
	])
	const toDetail=(item)=>{
		uni.navigateTo({
			url:'/pages/message/detail?type='+item.type
		})
	} 
</script>

<style>
</style>