<template>
	<view class="p-[16px] text-center bg-white">
		<image :src="state.imgUrl" mode="" class="w-[200px] h-[200px]"></image>
		<view class="text-[24px] font-bold mt-[20px] mb-[30px]">
			{{state.score}}分
		</view>
		<view class="text-left my-[10px]" v-for="item in state.list" :key="item.date">
			<view class="text-[16px] font-bold">
				{{item.date}}
			</view>
			<view class="flex my-[10px] p-[8px] rounded-[6px] gap-[10px]"
				:class="subitem.scoreType ?'bg-[#fff5f4] text-[#f00]':'bg-[#e1edcf] text-[#9bc2a0]'"
				v-for="subitem in item.appUserScoreRecordListRespList" :key="subitem">
				<view class="">
					{{subitem.createTime}}
				</view>
				<view class="flex-1">
					{{subitem.behavior}}
				</view>
				<view class="">
					{{(subitem.scoreType?'-':'+')+ subitem.score}}分
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref,
	} from 'vue';
	import {
		onLoad
	} from '@dcloudio/uni-app'
	const state = reactive({
		list: [],
		imgUrl: '',
		score: ''
	})
	onLoad(async (e) => {
		const {
			retCode,
			result
		} = await uni.Request.generateCodeToStream({
			accountId: e.id
		})
		if (retCode == '000') {
			state.imgUrl = result.qrCode
			state.score = result.score
		}
		const res = await uni.Request.listUserScore({
			accountId: e.id
		})
		if (res.retCode == '000')
			state.list = res.result
		console.log(state.list);
	})
</script>

<style>
</style>