<template>
	<view class="">
		<up-search placeholder="取保候审人姓名" v-model="state.nickName" maxlength="20" :showAction="false" class="pt-[10px] px-[10px]" @search="onSearch"></up-search>
		<scroll-view class="h-[90vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view
				class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] flex flex-col justify-center"
				v-for="item in state.list">
				<view class="flex items-center ">
					<!-- <image src="@/static/image/1.png" mode="" class="w-[50px] h-[50px] rounded-[4px] mr-[10px]"></image> -->
					<up-avatar :src="uni.BASE_FILE_URL+item.avatar" :size="50" shape="square" class="mr-[10px]"></up-avatar>
					<view class="">
						<view>
							<text class="font-bold text-[16px] text-[#333]">{{item.nickName}}</text>
						</view>
						<view class="my-[10px]">
							({{item.accusationTypeStr}})
						</view>
					</view>
				</view>
				<view class="bg-[#fff5f4] text-[#f00] flex justify-between px-[10px] py-[6px] my-[5px] rounded-[4px]"
					v-for="subItem in item.scoreRecordList" :key="subItem">
					<view class="">
						{{subItem.exceptionNum}}次
					</view>
					<view class="">
						{{subItem.behavior}}
					</view>
					<view class="">
						{{subItem.totalScore}}分
					</view>
				</view>
			</view>
			<up-loadmore :status="state.loadStatus" />
		</scroll-view>
		<Empty text="暂无异常报告" v-else />
	</view>
</template>

<script setup>
	import {
		ref,
		reactive
	} from 'vue';
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import Empty from '@/components/Empty'
	const state = reactive({
		list: [],
		pageNum: 1,
		nickName:'',
		loadStatus: 'loadmore',
	})
	const toDetail = (id) => {
		uni.navigateTo({
			url: '/pages/user/case/detail?id=' + id
		})
	}
	const getList = async () => {
		state.loadStatus = 'loading'
		const {
			retCode,
			result
		} = await uni.Request.listExceptionPage({
			pageSize: '6',
			nickName:state.nickName,
			pageNumber: state.pageNum
		})
		if (retCode == '000') {
			state.loadStatus = 'loadmore'
			if (result && result.records.length) {
				state.list.push(...result.records)
			} else {
				state.loadStatus = 'nomore'
			}
			console.log(state.list);
		}
	}
	const onSearch = ()=>{
		state.list = []
		state.pageNum = 1
		getList()
	}
	const scrolltolower = () => {
		if (state.loadStatus !== 'loadmore') return
		state.pageNum += 1
		getList()
	}
	onLoad(() => {
		getList()
	})
</script>

<style>
</style>