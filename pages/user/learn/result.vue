<template>
	<view class="flex flex-col items-center p-[16px]">
		<image src="../../../static/logo.png" mode="" class="w-[100px] h-[100px] mt-[40px]"></image>
		<view class="text-[18px] font-bold my-[30px]" v-if="state.isSuccess">
			恭喜你，所有的题目都答对了！继续保持优秀的表现！
		</view>
		<view class="text-[18px] font-bold my-[30px]" v-else>
			很遗憾，有X道题答案错误，请再接再厉！
		</view>
		<view class="text-[#00aaff]" @click="toAnswer">
			重新答题
		</view>
		<view class="w-full mt-[40px]" v-if="!state.isSuccess">
			<view class="text-[18px] font-bold">
				答题详情
			</view>
			<view class="p-[6px] my-[20px]" v-for="item in 4" :key="item">
				<view class="">
					<text class="text-[18px] font-bold">这里是题目名称这里是题目名称</text>
					<text class="text-[#999]">{{state.isMulit?' (多选)':' (单选)'}}</text>
				</view>
				<view class="text-[#999] my-[20px]">
					来源：这是来源于来源于
				</view>
				<view class="bg-[#eee] p-[6px] my-[10px] rounded-[8px]" v-for="item in state.options" :key="item.value"
					:class="{'bg-blue-500':item.value==state.answer}">
					{{item.label}}
				</view>
				<view class="font-bold py-[10px]">
					正确答案：B
				</view>
				<view class="font-bold">
					我的答案：B
				</view>
				<view class="text-[#999] my-[10px]">
					答案解析
				</view>
				<view class="text-[#999] p-[8px] bg-[#eee] rounded-[4px] text-[13px]">
					这里是解析解析这里是解析解析这里是解析解析这里是解析解析这里是解析解析这里是解析解析这里是解析解析这里是解析解析
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive
	} from 'vue';
	const state = reactive({
		isSuccess: false,
		isMulit: false,
		answer: 'B',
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
	})
	const toAnswer = ()=>{
		uni.navigateTo({
			url:'/pages/user/learn/answer'
		})
	}
</script>

<style>
</style>