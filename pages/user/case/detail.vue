<template>
	<view class="pt-[20px]">
		<template>
			<view class="text-center text-[16px] font-bold mb-[15px]">
				这是案例标题案例标题案例标题
			</view>
			<view class="m-[10px]">
				犯罪类型：发生的事根
			</view>
			<view class="m-[10px]">
				发布机关：发生的事根
			</view>
			<up-parse :content="content"></up-parse>
		</template>
		<template v-if="true">
			<video class="w-full"
				src="https://prod-streaming-video-msn-com.akamaized.net/a8c412fa-f696-4ff2-9c76-e8ed9cdffe0f/604a87fc-e7bc-463e-8d56-cde7e661d690.mp4"></video>
			<view class=" text-[16px] font-bold m-[10px]">
				这是案例标题案例标题案例标题
			</view>
			<view class="m-[10px]">
				犯罪类型：发生的事根
			</view>
			<view class="m-[10px]">
				发布机关：发生的事根
			</view>
		</template>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue';

	const content = ref(`  
		<p>露从今夜白，月是故乡明</p>  
		<img src="https://cdn.uviewui.com/uview/swiper/2.jpg" alt="Image Description" />  
	`);
</script>

<style>
</style>