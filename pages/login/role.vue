<template>
	<view class="p-[40px] bg-[#00aaff] box-border" :style="{height:pageHeight+'px'}">
		<view class="text-white text-center">
			请选择您的身份
		</view>
		<view class="bg-white p-[20rpx] rounded-[20rpx] my-[40rpx] text-center" @click="toLogin(0)">
			<view class="text-[20px] font-bold"> 非羁押管理人员 </view>
			<view class="text-[#999]"> 进入非羁押管理人员端 </view>
		</view>
		<view class="bg-white p-[20rpx] rounded-[20rpx] text-center" @click="toLogin(1)">
			<view class="text-[20px] font-bold"> 非羁押人员 </view>
			<view class="text-[#999]"> 进入非羁押人员端 </view>
		</view>
	</view>
</template>

<script setup>
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import { ref,computed } from 'vue';
	const toLogin = (type) => {
		uni.navigateTo({
			url: "/pages/login/index?type="+type,
		});
	};
	const pageHeight = ref(0)
	onLoad(()=>{
		uni.getSystemInfo({
			success: (e) => {
				pageHeight.value = e.windowHeight
			}
		})
	}) 
</script>

<style></style>