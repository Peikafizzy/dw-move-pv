<template>
	<view class="">
		<video class="w-full" v-if="state.isVideo"
			src="https://prod-streaming-video-msn-com.akamaized.net/a8c412fa-f696-4ff2-9c76-e8ed9cdffe0f/604a87fc-e7bc-463e-8d56-cde7e661d690.mp4"></video>
		<view class="p-[16px]">
			<view class="">
				<text class="text-[18px] font-bold">这里是题目名称这里是题目名称</text>
				<text class="text-[#999]">{{state.isMulit?' (多选)':' (单选)'}}</text>
			</view>
			<view class="text-[#999] my-[20px]">
				来源：这是来源于来源于
			</view>
			<view class="bg-[#eee] p-[6px] my-[10px] rounded-[8px]" v-for="item in state.options" :key="item.value"
				:class="{'bg-blue-500':state.selected.includes(item.value)}" @click="state.onSelect(item)">
				{{item.label}}
			</view>
			<view class="flex justify-between mt-[80px] gap-10">
				<up-button text="上一题" shape="circle"></up-button>
				<up-button type="primary" text="完成答题" shape="circle" :disabled="!state.selected.length"
					@click="state.onSubmit"></up-button>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive
	} from 'vue';
	const state = reactive({
		selected: [],
		isVideo: true,
		isMulit: false,
		options: [{
			label: 'A.答案1',
			value: 'A'
		}, {
			label: 'B.答案2',
			value: 'B'
		}, {
			label: 'C.答案3',
			value: 'C'
		}],
		onSelect(item) {
			const index = state.selected.findIndex(
				(e) => item.value == e
			);
			if (index > -1) state.selected.splice(index, 1)
			else if (state.isMulit)
				state.selected.push(item.value)
			else
				state.selected = [item.value]
		},
		onSubmit() {
			uni.redirectTo({
				url: '/pages/user/learn/result'
			})
		}
	})
</script>

<style>
</style>