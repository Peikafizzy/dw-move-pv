<template>
	<view class="pt-[20px]">
		<template v-if="!detailInfo.type">
			<view class="text-center text-[16px] font-bold mb-[15px]">
				{{detailInfo.title}}
			</view>
			<view class="m-[10px]">
				发布作者：{{detailInfo.publishUnitName}}
			</view>
			<up-parse :content="detailInfo.content"></up-parse>
		</template>
		<template v-else>
			<video class="w-full"
				src="https://prod-streaming-video-msn-com.akamaized.net/a8c412fa-f696-4ff2-9c76-e8ed9cdffe0f/604a87fc-e7bc-463e-8d56-cde7e661d690.mp4"></video>
			<view class=" text-[16px] font-bold m-[10px]">
				{{detailInfo.title}}
			</view>
			<view class="m-[10px]">
				发布作者：{{detailInfo.publishUnitName}}
			</view>
		</template>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue';
	import {
		onLoad
	} from '@dcloudio/uni-app'
	const detailInfo = ref({})
	onLoad(async (e) => {
		uni.Request.lawAddReadNum({
			lawId: e.id
		})
		const {
			retCode,
			result
		} = await uni.Request.lawDetail({
			lawId: e.id
		})
		if (retCode == '000')
			detailInfo.value = result
	})
</script>

<style>
</style>