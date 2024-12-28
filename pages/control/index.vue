<template>
	<view class="">
		<up-search placeholder="取保候审人姓名" v-model="keyword" :showAction="false" class="pt-[10px] px-[10px]"></up-search>
		<view
			class="relative text-[#666] bg-white rounded-[4px] border border-[#ccc] border-solid m-[10px] p-[10px] flex items-center"
			v-for="item in list" :key="item" @click="state.toArchives">
			<view class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
				:style="{color: state.colorObj[item.type],background:state.bgcolorObj[item.type]}">
				{{state.statusObj[item.type]}}
			</view>
			<image src="@/static/image/1.png" mode="" class="w-[72px] h-[72px] rounded-[4px] mr-[10px]"></image>
			<view class="">
				<view>
					<text class="font-bold text-[16px] text-[#333]">{{item.name}}</text>
				</view>
				<view class="my-[10px]">
					{{item.event}}
				</view>
				<view class="my-[5px]">
					{{item.phone}}
				</view>
			</view>
			<view class="flex gap-10 absolute right-[10px] bottom-[10px]">
				<view class="">
					<up-icon name="../../static/icon/local.png" size="24"></up-icon>
				</view>
				<view class="" @click.stop="state.toCode">
					<up-icon name="../../static/icon/qrcode.png" size="24"></up-icon>
				</view>
			</view>
		</view>
		<Tabbar :type="userStore.userInfo.type"></Tabbar>
	</view>
</template>

<script setup>
	import {
		ref,
		reactive
	} from 'vue';
	import Tabbar from '@/components/Tabbar';
	import {
		useUserStore
	} from '@/stores/modules/user'
	const userStore = useUserStore()
	const keyword = ref('')
	const list = ref([{
			name: '张三',
			phone: '1355435435',
			event: '交通肇事罪',
			type: '0'
		},
		{
			name: '张三',
			phone: '1355435435',
			event: '交通肇事罪',
			type: '1'
		},
		{
			name: '张三',
			phone: '1355435435',
			event: '交通肇事罪',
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
			'0': '未开始监管',
			'1': '监管结束',
			'2': '监管中'
		},
		toArchives() {
			uni.navigateTo({
				url: '/pages/control/archives'
			})
		},
		toCode() {
			uni.navigateTo({
				url: '/pages/control/qrcode'
			})
		}
	})
	const toScan = () => {
		uni.scanCode({
			success: function(res) {
				// console.log('条码类型：' + res.scanType);
				address.value = res.result;
			}
		});
	}
</script>

<style>
</style>