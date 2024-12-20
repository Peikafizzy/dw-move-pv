<template>
	<view class="overflow-hidden">
		<up-search placeholder="取保候审人姓名" v-model="keyword" :showAction="false" class="pt-[10px] px-[10px]"
			v-if="userStore.userInfo.type=='3'"></up-search>
		<view
			class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] flex items-center"
			v-for="item in list" :key="item" @click="toDetail(item)">
			<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
				:style="{color: state.colorObj[item.type],background:state.bgcolorObj[item.type]}">
				{{state.statusObj[item.type]}}
			</view>
			<image src="@/static/image/1.png" mode="" class="w-[72px] h-[72px] rounded-[4px] mr-[10px]"></image>
			<view class="flex-1">
				<view v-if="userStore.userInfo.type=='5'">
					<text class="font-bold text-[18px] text-[#333]">{{item.name}}</text>
					<text> (民警)</text>
				</view>
				<template v-if="userStore.userInfo.type=='3'">
					<view class="font-bold text-[18px] text-[#333]">
						传唤 张三
					</view>
					<view class="my-[10px]">
						{{item.time}}
					</view>
					<view class="my-[10px]">
						发起人：{{item.name}}
					</view>
				</template>
				<view class="my-[10px]">
					传唤时间：{{item.time}}
				</view>

				<view class="my-[10px]">
					传唤地点：{{item.address}}
				</view>
				<view class="text-right" :style="{color: state.colorObj[item.type]}" v-if="userStore.userInfo.type=='3'" @click.stop="toEvaluate">
					未评价
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import {
		useUserStore
	} from '@/stores/modules/user'
	const userStore = useUserStore()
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
			type: '1'
		},
		{
			name: '张伟',
			time: '2024/11/22 11:11:11',
			duration: '7',
			address: '厦门检察院',
			type: '1'
		},
		{
			name: '张伟',
			time: '2024/11/22 11:11:11',
			duration: '7',
			address: '厦门检察院',
			type: '1'
		},
		{
			name: '张伟',
			time: '2024/11/22 11:11:11',
			duration: '7',
			address: '厦门检察院',
			type: '1'
		},
		{
			name: '张伟',
			time: '2024/11/22 11:11:11',
			duration: '7',
			address: '厦门检察院',
			type: '2'
		},
	])
	const keyword = ref('')
	const state = reactive({
		colorObj: {
			'0': '#ffaa00',
			'1': '#0055ff',
			'2': '#f00'
		},
		bgcolorObj: {
			'0': 'rgb(254,238,177)',
			'1': 'rgb(217,234,250)',
			'2': 'rgb(247,163,163)'
		},
		statusObj: {
			'0': '待处理',
			'1': '已接受',
			'2': '已拒绝'
		}
	})
	const toDetail = ()=>{
		uni.navigateTo({
			url:'/pages/call/detail'
		})
	}
	const toEvaluate = () =>{
		uni.navigateTo({
			url:'/pages/call/evaluate'
		})
	}
	onLoad(() => {
		if (userStore.userInfo.type == '3')
			uni.setNavigationBarTitle({
				title: '传唤记录'
			});
	})
</script>

<style>
</style>