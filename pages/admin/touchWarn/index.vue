<template>
	<view class="">
		<up-search placeholder="取保候审人姓名" v-model="keyword" :showAction="false" class="pt-[10px] px-[10px]"></up-search>
		<Empty text="暂无同案接触告警" v-if="false" />
		<view
			class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] flex"
			v-for="item in list" :key="item" @click="toMap(item)">
			<view class="mr-[12px] relative w-[120px]">
				<image src="@/static/image/1.png" mode="" class="w-[50px] h-[50px] rounded-[25px] absolute"
					:style="{left: `${index*16}px`}" v-for="(item,index) in list"></image>
			</view>
			<view class="flex-1">
				<view>
					<text class="font-bold text-[18px] text-[#333]">{{item.name}}</text>
				</view>
				<view class="my-[10px]">
					{{item.time}}
				</view>
				<view class="my-[5px]">
					地点：{{item.address}}
				</view>
				<view class="my-[5px]">
					时间：{{item.time}}
				</view>
				<view class="my-[5px]">
					时长：{{'1小时0分50秒'}}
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
			name: '张伟',
			time: '2024/11/22 11:11:11',
			duration: '7',
			address: '厦门检察院',
			type: '0'
		},
		{
			name: '张伟',
			time: '2024/11/22 11:11:11',
			duration: '7',
			address: '厦门检察院',
			type: '2'
		},
		{
			name: '张伟',
			time: '2024/11/22 11:11:11',
			duration: '7',
			address: '厦门检察院',
			type: '2'
		},
		{
			name: '张伟',
			time: '2024/11/22 11:11:11',
			duration: '7',
			address: '厦门检察院',
			type: '2'
		},
	])
	const toMap = ()=>{
		uni.navigateTo({
			url:'/pages/map/index'
		})
	}
</script>

<style>
</style>