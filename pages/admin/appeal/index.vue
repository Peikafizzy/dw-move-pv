<template>
	<view class="">
		<up-search placeholder="取保候审人姓名" v-model="keyword" :showAction="false" class="pt-[10px] px-[10px]" v-if="userStore.userInfo.type=='0'"></up-search>
		<Empty text="暂无申诉记录" v-if="false" />
		<view
			class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]"
			v-for="item in list" :key="item" @click="toDetail">
			<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
				:style="{color: state.colorObj[item.type],background:state.bgcolorObj[item.type]}">
				{{state.statusObj[item.type]}}
			</view>
			<view class="font-bold text-[18px] text-[#333]">
				{{item.name}}
			</view>
			<view class="my-[16px]">
				{{item.time}}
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
		useUserStore
	} from '@/stores/modules/user'
	import Empty from '@/components/Empty'
	const userStore = useUserStore()
	const list = ref([{
			name: '张三提交的进入禁止区域申诉',
			time: '2024-11-15 12:00:00进入禁止区域',
			type: '0'
		},
		{
			name: '张三提交的进入禁止区域申诉',
			time: '2024-11-15 12:00:00进入禁止区域',
			duration: '7',
			type: '1'
		},
		{
			name: '张三提交的进入禁止区域申诉',
			time: '2024-11-15 12:00:00进入禁止区域',
			duration: '7',
			type: '2'
		},
	])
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
			'1': '已同意',
			'2': '已拒绝'
		}
	})
	const toDetail = () =>{
		uni.navigateTo({
			url:'/pages/admin/appeal/detail'
		})
	}
	const keyword =ref('')
</script>

<style>
</style>