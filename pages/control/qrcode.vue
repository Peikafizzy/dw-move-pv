<template>
	<view class="p-[16px] text-center bg-white">
		<!-- <image src="../../static/image/red.png" mode="" class="w-[200px] h-[200px]"></image> -->
		<view class="text-[24px] font-bold mt-[20px] mb-[30px]">
			50分
		</view>
		<view class="text-left my-[10px]" v-for="item in list" :key="item.time">
			<view class="text-[16px] font-bold">
				{{item.time}}
			</view>
			<view class="flex my-[10px] p-[8px] rounded-[6px] gap-[10px]" :class="subitem.type ?'bg-[#e1edcf] text-[#9bc2a0]':'bg-[#fff5f4] text-[#f00]'" v-for="subitem in item.arr" :key="item">
				<view class="">
					{{subitem.time}}
				</view>
				<view class="flex-1">
					{{subitem.name}}
				</view>
				<view class="">
					{{subitem.score}}
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { reactive } from 'vue';

const list = reactive(
[{
	time:'2024/11/15',
	arr:[
		{
			time:'12:00',
			name:'擅自离开活动区域',
			score:'-30分',
			type:0
		},
		{
			time:'12:00',
			name:'赃物上缴',
			score:'+30分',
			type:1
		}
	]
},
{
	time:'2024/11/14',
	arr:[
		{
			time:'12:00',
			name:'擅自离开活动区域',
			score:'-30分',
			type:0
		},
		{
			time:'12:00',
			name:'赃物上缴',
			score:'+30分',
			type:1
		}
	]
},
]
)
</script>

<style>
</style>