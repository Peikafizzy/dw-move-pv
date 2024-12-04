<template>
	<view class="">
		<up-navbar title="我的轨迹">
			<template #left>
				<view class="u-nav-slot flex">
					<up-icon name="arrow-left" size="19" @click="back"></up-icon>
				</view>
			</template>
			<template #right>
				<view class="text-[#55aaff]" @click="toRecord">
					申诉记录
				</view>
			</template>
		</up-navbar>
		<image src="@/static/image/locate.jpg" mode="aspectFill" class="w-full h-[400px]"></image>
		<view class="text-center my-[10px] font-bold text-[18px]">
			报警记录({{list.length}})
		</view>
		<view class="p-[15px]" v-for="item in list" :key="item">
			<view class="mb-[10px]">
				{{item.time}}
			</view>
			<view class="flex justify-between">
				<view class="flex">
					<u-icon name="map-fill" color="blue"></u-icon>
					<text class="">
						{{item.address}}
					</text>
				</view>
				<view class="text-[#f00] bg-[#FFF5F4] rounded-[4px] p-[2px]">
					{{item.tips}}
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue';
	const list = ref([{
			time: '2024/11/11 08:00:00',
			address:'厦门市集美区',
			tips:'离开限制区域'
		},
		{
			time: '2024/11/11 08:00:00',
			address:'厦门市集美区',
			tips:'离开限制区域'
		},
		{
			time: '2024/11/11 08:00:00',
			address:'厦门市集美区',
			tips:'离开限制区域'
		},
		{
			time: '2024/11/11 08:00:00',
			address:'厦门市集美区',
			tips:'离开限制区域'
		},
	])
	const back = () =>{
		uni.navigateBack({
			delta:1
		})
	}
	const toRecord = () =>{
		uni.navigateTo({
			url:'/pages/admin/appeal/index'
		})
	}
</script>

<style lang="scss" scoped>
	:deep(.u-steps-item__content--column) {
		margin-top: 0px !important;
		padding-bottom: 16px !important;
	}
</style>