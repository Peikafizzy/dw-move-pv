<template>
	<view class="">
		<up-search placeholder="取保候审人姓名" v-model="state.nickName" maxlength="50" :showAction="false"
			class="pt-[10px] px-[10px]" @search="state.onSearch"></up-search>
		<scroll-view class="h-[80vh]" scroll-y @scrolltolower="scrolltolower" v-if="state.list.length">
			<view class="">
				<view class="p-[10px] u-border-bottom flex items-center" v-for="item in state.list">
					<up-checkbox
					        :name="item.accountId"
					        usedAlone
							@change="state.selectItem($event,item)"
					        v-model:checked="item.checked"
					    >
						<template #label>
					<view class="flex flex-1 p-[20px] gap-10 items-center rounded-[8px] bg-white" style="border: 1px solid #999;">
						<image :src="BASE_FILE_URL+item.avatar" mode="" class="w-[60px] h-[60px] rounded-[6px]"></image>
						<view class="flex flex-col justify-between">
							<view class="">
								{{item.nickName}}
							</view>
							<view class="text-[13px] text-[#999]">
								{{item.accusationStr}}
							</view>
							<view class="text-[13px] text-[#999]">
								{{item.idNumber}}
							</view>
							<view class="text-[13px] text-[#999]">
								{{item.address}}
							</view>
						</view>
					</view>
					</template>
					</up-checkbox>
				</view>
			</view>
			<up-loadmore :status="state.loadStatus" />
		</scroll-view>
		<Empty text="暂无同案人员" v-else />
		<view class="fixed bottom-0 w-full">
			<view class="px-[20px]">
				<up-button type="primary" :disabled="!state.selectList.length" :text="state.selectList.length?`已选择${state.selectList.length}人,确认` :'确定'" shape="square" @click="state.onSubmit"></up-button>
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
	import {
		BASE_FILE_URL
	} from '@/config'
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
		selectItem(checked,item){
			let index = state.selectIdList.findIndex(value=>value==item.accountId)
			if(index<0){
				state.selectIdList.push(item.accountId)
				state.selectList.push(item)
			}
			else{
				state.selectIdList.splice(index,1)
				state.selectList.splice(index,1)
			}
		},
		onSubmit(){
			uni.$emit('getAccomp',state.selectList)
			uni.navigateBack()
		}
	})
	const getList = async () => {
		state.loadStatus = 'loading'
		const {
			retCode,
			result
		} = await uni.Request.listAccomplice({
			pageSize: '10',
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
		}
	}
	const scrolltolower = () => {
		if (state.loadStatus !== 'loadmore') return
		state.pageNum += 1
		getList()
	}
	onLoad(() => {
		uni.$on('getAccomp',(data)=>{
			if(data&&data.length>0)
			uni.$off('getAccomp');
		})
		state.onSearch()
	})
</script>

<style scoped>
:deep(.u-checkbox__label-wrap){
	width: 100%;
}
:deep(.cursor-pointer){
	width: 100%;
}
</style>