<template>
	<view class="">
		<up-navbar title="每日签到">
			<template #left>
				<view class="u-nav-slot flex">
					<up-icon name="arrow-left" size="19" @click="back"></up-icon>
				</view>
			</template>
			<template #right>
				<view class="text-[#55aaff]" @click="toRecord">
					签到记录
				</view>
			</template>
		</up-navbar>
		<image src="@/static/image/locate.jpg" mode="aspectFill" class="w-full h-[400px]"></image>
		<view class="text-center flex flex-col items-center mt-[20px]">
			<up-steps :current="list.length" activeIcon="checkmark-circle-fill" direction="column"
				activeColor="#969799">
				<up-steps-item :title="item.time" v-for="item in list" :key="item" iconSize="20"></up-steps-item>
			</up-steps>
			<view class="w-[250px]">
				<up-button type="primary" text="签到" shape="circle" disabled></up-button>
				<view class="text-[#999] text-[13px] mt-[10px]">今日你还未签到</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue';
	const list = ref([{
			time: '08:00:00 ~ 11:00:00'
		},
		{
			time: '08:00:00 ~ 11:00:00'
		},
		{
			time: '08:00:00 ~ 11:00:00'
		},
		{
			time: '08:00:00 ~ 11:00:00'
		},
	])
	const back = () =>{
		uni.navigateBack({
			delta:1
		})
	}
	const toRecord = () =>{
		uni.navigateTo({
			url:'/pages/signIn/index'
		})
	}
</script>

<style lang="scss" scoped>
	:deep(.u-steps-item__content--column) {
		margin-top: 0px !important;
		padding-bottom: 16px !important;
	}
</style>