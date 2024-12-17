<template>
	<view class="p-[16px] bg-white relative">
		<u-icon :name="state.statusImgObj['0']" class="absolute right-[20px] top-[20px]" size="60"></u-icon>
		<Description label="抽查对象" value="李四" />
		<Description label="抽查时间" value="2024/11/11 11/11" />
		<Description label="回复时间" value="2024/11/11 11/11" />
		<Description label="位置地点">
			<template #value>
				<view class="flex justify-between">
					<view class="">
						厦门市集美区
					</view>
					<view class="text-[#0055ff] font-normal">
						<u-icon name="../../static/icon/guide.png" size="24" @click="state.toMap"></u-icon>
					</view>
				</view>
			</template>
		</Description>
		<Description label="抽查人" value="李四 (民警)" />
		<Description label="评价时间" value="2024/11/11 11/11" />
		<Description label="抽查结果" value="正常" />
		<Description label="加/扣分" value="+55" />
		<Description label="结果说明" value="这里是结果说明结果说明结果说明结果说明结果说明结果说明结果说明结果说明结果说明" />
	</view>
</template>

<script setup>
	import Description from '@/components/Description';
	import {
		reactive,
		ref
	} from 'vue';
	const detailInfo = ref({
		fileList: [{
			url: 'https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img',
		}, {
			url: 'https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img',
		}]
	})
	const state = reactive({
		statusImgObj: {
			'0': '../../static/image/processed.png',
			'1': '../../static/image/timeOut.png',
		},
		toMap(){
			uni.navigateTo({
				url:'/pages/map/index'
			})
		}
	})
</script>

<style>
</style>