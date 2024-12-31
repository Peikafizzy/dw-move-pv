<template>
	<view class="">
		<view
			class="m-[10px] rounded-[16px] border border-[#ccc] border-solid flex items-center px-[10px] py-[4px] shadow-black shadow"
			v-for="item in state.list" :key="item.messageType" @click="toDetail(item)">
			<view class="w-[60px] h-[60px] flex justify-center items-center rounded-[8px]"
				:class="state.iconClassObj[item.messageType]">
				<u-icon :name="state.iconObj[item.messageType]" color="#fff" size="36"></u-icon>
			</view>
			<view class="w-[78vw] pl-[10px]">
				<view class="flex justify-between items-center mb-[10px]">
					<view class="text-[18px] font-bold">
						{{state.messageTypeObj[item.messageType]}}
					</view>
					<view class="text-[13px] text-[#999]">
						{{state.createTime}}
					</view>
				</view>
				<view class="up-line-1">
					{{item.messageContent}}
				</view>
			</view>
		</view>
		<Empty text="暂无消息" v-if="!state.list.length" />
		<Tabbar :type="userStore.userInfo.type"></Tabbar>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import Tabbar from '@/components/Tabbar';
	import {
		useUserStore
	} from '@/stores/modules/user'
	
	import {
		onShow
	} from '@dcloudio/uni-app'
		import Empty from '@/components/Empty'
	const userStore = useUserStore()
	const state = reactive({
		messageTypeObj: {
			0: '告警消息',
			1: '提醒通知',
			2: '系统消息'
		},
		iconObj: {
			0: 'warning-fill',
			1: 'email-fill',
			2: 'setting-fill'
		},
		iconClassObj: {
			0: 'bg-[#f00]',
			1: 'bg-[#ffaa00]',
			2: 'bg-[#00aaff]'
		},

	})
	const toDetail = (item) => {
		uni.navigateTo({
			url: '/pages/message/detail?type=' + item.messageType
		})
	}
	onShow(async () => {
		const {
			retCode,
			result
		} = await uni.Request.messageListPage()
		if(retCode =='000')
		state.list = result
	})
</script>

<style>
</style>