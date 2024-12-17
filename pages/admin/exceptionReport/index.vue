<template>
	<view class="">
		<up-search placeholder="取保候审人姓名" v-model="keyword" :showAction="false" class="pt-[10px] px-[10px]"></up-search>
		<Empty text="暂无异常报告" v-if="false"/>
		<view class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] flex flex-col justify-center"
			v-for="item in 4" >
			<view class="flex items-center ">
				<image src="@/static/image/1.png" mode="" class="w-[50px] h-[50px] rounded-[4px] mr-[10px]"></image>
				<view class="">
					<view>
						<text class="font-bold text-[16px] text-[#333]">张三</text>
					</view>
					<view class="my-[10px]">
						(交通肇事罪)
					</view>
				</view>
			</view>
			<view class="bg-[#fff5f4] text-[#f00] flex justify-between px-[10px] py-[6px] my-[5px] rounded-[4px]" v-for="item in 3">
				<view class="">
					4次
				</view>
				<view class="">
					擅自离开活动区域
				</view>
				<view class="">
					-30分
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue';
	import Empty from '@/components/Empty'
	const keyword = ref('')
	const list = ref([{
		name: '张三'
	}])
</script>

<style>
</style>