<template>
	<view class="">
		<!-- <up-navbar title="每日签到" placeholder="">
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
		</up-navbar> -->
		<!-- <image src="@/static/image/locate.jpg" mode="aspectFill" class="w-full h-[450px]"></image> -->
		<view class="h-[50vh] overflow-hidden">
			<Map />
		</view>
		<view class="text-center flex flex-col items-center mt-[40px] relative">
			<view class="text-[#55aaff] absolute text-[13px] bottom-[60px] right-[10px] w-[36px] h-[36px] rounded-[26px] bg-white p-[8px]" @click="toRecord">
				签到记录
			</view>
			<up-steps :current="list.length" activeIcon="checkmark-circle-fill" direction="column"
				activeColor="#00aaff">
				<up-steps-item :title="item.time" v-for="item in list" :key="item" iconSize="20"></up-steps-item>
			</up-steps>
			<view class="w-[250px] mt-[60px]">
				<up-button type="primary" text="13:00:00 签到" shape="circle" disabled></up-button>
				<view class="text-[#999] text-[13px] mt-[10px]">今日你还未签到</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import Map from '../map/index'
	import {
		onLoad,
	} from '@dcloudio/uni-app'
	import {
		ref
	} from 'vue';
	const list = ref([{
			time: ' 第一次 08:00:00 ~ 11:00:00'
		},
		{
			time: '第二次 11:00:00 ~ 13:00:00'
		},
		{
			time: '第三次 13:00:00 ~ 14:00:00'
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
	const init = async() =>{
		const {retCode,result} = await uni.Request.listUserTodaySign()
	}
	onLoad(()=>{
		init()
	})
</script>

<style lang="scss" scoped>
	:deep(.u-steps-item__content--column) {
		margin-top: 0px !important;
		padding-bottom: 24px !important;
		font-size: 14px;
	}
</style>