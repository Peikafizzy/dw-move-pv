<template>
	<view class="p-[40px] bg-[#00aaff] box-border" :style="{height:pageHeight+'px'}">
		<view class="text-white text-center">
			请选择您的身份
		</view>

		<view class="bg-white p-[20px] rounded-[10px] my-[20px] text-center" @click="toLogin(5)">
			<view class="text-[20px] font-bold"> 非羁押人员 </view>
			<view class="text-[#999] my-[10px] text-[13px]"> 进入非羁押人员端 </view>
		</view>
		<view class="bg-white p-[20px] rounded-[10px]  text-center" @click="toLogin(3)">
			<view class="text-[20px] font-bold"> 民警/检察官/法官 </view>
			<view class="text-[#999] my-[10px] text-[13px]"> 进入民警/检察官/法官端 </view>
		</view>
	</view>
</template>

<script setup>
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import {
		useUserStore
	} from '@/stores/modules/user'
	import {
		ref,
		computed
	} from 'vue';
	// #ifndef H5
	const keepAlive = uni.requireNativePlugin('Ba-KeepAliveSuit')
	// #endif
	const userStore = useUserStore()
	const toLogin = (type) => {
		userStore.userInfo.type = type
		uni.navigateTo({
			url: "/pages/login/index",
		});
	};
	const pageHeight = ref(0)
	onLoad(() => {
		uni.getSystemInfo({
			success: (e) => {
				pageHeight.value = e.windowHeight
				userStore.appVersion = e.appWgtVersion
			}
		})
		keepAlive.isIgnoringBattery(
			res => {
				if (!res.data.isIgnoring)
					keepAlive.requestIgnoreBattery(
						res => {
							console.log(res);
						});
			});
	})
</script>

<style></style>