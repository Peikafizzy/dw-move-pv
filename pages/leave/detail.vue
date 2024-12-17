<template>
	<view class="p-[16px] bg-white">
		<Description label="申请人">
			<template #value>
				<view class="flex justify-between">
					<view class="">
						张三
					</view>
					<view class="text-[#0055ff] font-normal" @click="state.toArchives">
						查看
					</view>
				</view>
			</template>
		</Description>
		<Description label="申请类型" value="离开限制区域" />
		<Description label="开始时间" value="2024/11/11 11/11" />
		<Description label="结束时间" value="2024/11/11 11/11" />
		<Description label="目的地">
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
		<Description label="请假事由" value="这是请假事由请假事由请假事由请假事由请假事由请假事由" />
		<Description label="审批人" value="余飞 (民警)" />
		<Description label="审批时间" value="2024/11/11 11/11" />
		<Description label="审批结果" value="同意" />
		<Description label="审批意见" value="这个是审批意见审批意见审批意见审批意见审批意见" />
		<Description label="审批意见" bold>
			<template #value>
				<view class="font-normal">
					<up-textarea v-model="state.opinion" placeholder="请输入审批意见" count maxlength="200"></up-textarea>
				</view>
			</template>
		</Description>
		<view class="flex justify-between mt-[40px] gap-10">
			<up-button text="拒绝" shape="circle"></up-button>
			<up-button type="primary" text="同意" shape="circle" @click="state.onSubmit"></up-button>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive
	} from 'vue';
	import Description from '@/components/Description';
	const state = reactive({
		opinion: '',
		toArchives(){
			uni.navigateTo({
				url:'/pages/control/archives'
			})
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