<template>
	<view class="p-[16px]  bg-white relative">
		<view class="pb-[50px]">
			<Description label="标题" value="标题标题标题" />
			<Description label="任务详情" value="这是任务详情任务详情说明" />
			<Description label="接收人" value="张三" />
			<Description label="截止时间" value="2024/11/11 11/11" />
			<Description label="激励分值" value="5" />
			<u-line></u-line>
			<view class="text-[18px] font-bold my-[20px]">
				完成情况
			</view>
			<up-collapse :border="false">
				<up-collapse-item :border="false" v-for="item in 3" :key="item">
					<template #icon>
						<image src="../../../static/logo.png" mode="" class="w-[50px] h-[50px] rounded-[6px]" />
					</template>
					<template #title>
						<view class="flex flex-col justify-between gap-20 text-[13px] text-[#999]">
							<view class="">
								<text class="text-[16px] font-bold text-[#333]">张三</text> (检察官)
							</view>
							<view class="">
								2024/11/14 11:11
							</view>
						</view>
					</template>
					<template #value>
						<text class="text-[13px] text-[#999]">折叠</text>
					</template>
					<view class="">
						<view class="">
							这是完成情况这是完成情况这是完成情况这是完成情况这是完成情况这是完成情况这是完成情况
						</view>
						<view class="my-[10px]">
							pdf
						</view>
						<up-upload :fileList="detailInfo.fileList" name="1" :deletable="false" :maxCount="3">
							<view class="">
							</view>
						</up-upload>
						<view class="text-[13px] text-[#999] flex gap-10">
							<up-icon name="map-fill"></up-icon>
							<text>厦门市萨芬撒看见</text>
						</view>
					</view>
				</up-collapse-item>
			</up-collapse>
			
		</view>
		<view class="fixed bottom-0  w-[90%]">
			<up-button type="primary" text="填写完成情况" shape="square" @click="toFinish"></up-button>
		</view>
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
	const toFinish = () =>{
		uni.navigateTo({
			url:'/pages/user/activity/finish'
		})
	}
</script>

<style>
</style>