<template>
	<view class="">
		<!-- <Empty text="暂无法律法规" /> -->
		<view class=" bg-white p-[10px] u-border-bottom flex items-center" v-for="item in 4" :key="item" @click="toDetail">
			<view class="flex-1 pr-[10px]">
				<view class="u-line-2 mb-[10px] font-bold">
					关于王某某盗窃案典型案例
				</view>
				<view class="text-[13px] text-[#999]">
					发布机关
				</view>
				<view class="text-[13px] text-[#999] flex justify-between" >
					<view class="">
						2024年11月14日
					</view>
					<view class="">
						阅读15
					</view>
				</view>
			</view>
			<image src="@/static/image/1.png" mode="" class="w-[100px] h-[80px] rounded-[8px]"></image>
		</view>
	</view>
</template>

<script setup>
	import Empty from '@/components/Empty'
	const toDetail = () =>{
		console.log(134);
		uni.navigateTo({
			url:'/pages/user/case/detail'
		})
	}
</script>

<style>
</style>