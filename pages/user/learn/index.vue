<template>
	<view class="">
		<!-- <Empty text="暂无法律法规" /> -->
		<view class="py-[10px] bg-white px-[4px] u-border-bottom flex items-center" v-for="(item,index) in 4" :key="item" @click="toDetail">
			<view class="flex-1 pr-[10px]">
				<view class="u-line-2 mb-[10px] font-bold">
					这是标题这是标题这是标题这是标题这标题这是标题这是标题这是标题这标题这是标题这是标题这是标题这是标题这是标题这是标题这是标题
				</view>
				<view class="text-[13px] text-[#999]">
					发布机关
				</view>
				<view class="text-[13px] text-[#999] flex justify-between" >
					<view class="">
						2024年11月14日
					</view>
						<text v-if="index">未作答</text>
						<text v-else class="text-[#0055ff]">已作答 </text>
						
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
			url:'/pages/law/detail'
		})
	}
</script>

<style>
</style>