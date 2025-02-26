<template>
	<view class="py-[16px] pb-[50px] text-center bg-white">
		<image :src="state.imgUrl" mode="" class="w-[200px] h-[200px]"></image>
		<view class="text-[24px] font-bold mt-[20px] mb-[30px]">
			{{state.score}}分
		</view>
		<view class="text-left my-[10px] p-[16px]" v-for="item in state.list" :key="item.date">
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
					{{(subitem.scoreType?'':'+')+ subitem.score}}分
				</view>
			</view>
		</view>
		<view class="fixed bottom-0 w-full">
			<view class="px-[20px]">
				<up-button type="primary" text="加/扣分" shape="square" @click="state.toEdit"></up-button>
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
		onLoad,
		onShow
	} from '@dcloudio/uni-app'
	const state = reactive({
		list: [],
		imgUrl: '',
		score: '',
		accountId:'',
		toEdit(){
			uni.navigateTo({
				url:'/pages/control/editScore?id='+state.accountId
			})
		},
		async getData(){
			const {
				retCode,
				result
			} = await uni.Request.generateCodeToStream({
				accountId: state.accountId
			})
			if (retCode == '000') {
				state.imgUrl = result.qrCode
				state.score = result.score
			}
			const res = await uni.Request.listUserScore({
				accountId: state.accountId
			})
			if (res.retCode == '000')
				state.list = res.result
		}
	})
	onShow(()=>{
		state.getData()
	})
	onLoad(async (e) => {
		state.accountId =e.id
	})
</script>

<style>
</style>