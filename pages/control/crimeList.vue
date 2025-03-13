<template>
	<view class="">
		<up-search placeholder="罪名" v-model="state.accusationName" maxlength="50" :showAction="false"
			class="pt-[10px] px-[10px]" @search="state.onSearch"></up-search>
		<scroll-view class="h-[80vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view class="">
				<view class="p-[10px] u-border-bottom flex justify-between items-center" v-for="item in state.list"
					@click="state.selectItem(item)">
					<view class="">
						{{item.accusationName}}
					</view>
					<up-icon name="checkmark" color="#2979ff" size="28" v-if="state.selectIdList.includes(item.accusationId)"></up-icon>
				</view>
			</view>
			<up-loadmore :status="state.loadStatus" />
		</scroll-view>
		<Empty text="暂无罪名数据" v-else />
		<view class="fixed bottom-0 w-full">
			<view class="px-[20px]">
				<up-button type="primary" text="确定" shape="square" @click="state.onSubmit"></up-button>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
	} from 'vue';
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import Empty from '@/components/Empty'
	const state = reactive({
		accusationName: '',
		selectIdList:[],
		selectList:[],
		loadStatus: 'loadmore',
		pageNum: 1,
		list: [],
		onSearch() {
			state.list=[]
			state.pageNum=1
			state.selectIdList=[]
			state.selectList=[]
			getList()
		},
		selectItem(item){
			let index = state.selectIdList.findIndex(value=> value==item.accusationId)
			if(index<0){
				state.selectIdList.push(item.accusationId)
				state.selectList.push(item)
			}
			else{
				state.selectIdList.splice(index,1)
				state.selectList.splice(index,1)
			}
		},
		onSubmit(){
			setTimeout(()=>{		
			uni.$emit('getCrime',state.selectList)
			uni.navigateBack()
			},200)
		}
	})
	const getList = async () => {
		state.loadStatus = 'loading'
		const {
			retCode,
			result
		} = await uni.Request.listAccusationPage({
			accusationName: state.accusationName,
			pageSize: '20',
			pageNumber: state.pageNum
		})
		if (retCode == '000') {
			state.loadStatus = 'loadmore'
			if (result && result.records.length) {
				state.list.push(...result.records)
			} else {
				state.loadStatus = 'nomore'
			}
		}
	}
	const scrolltolower = () => {
		if (state.loadStatus !== 'loadmore') return
		state.pageNum += 1
		getList()
	}
	onLoad(() => {
		uni.$on('getCrime',(data)=>{
			if(data&&data.length>0)
			uni.$off('getCrime');
		})
		state.onSearch()
	})
</script>

<style>
</style>