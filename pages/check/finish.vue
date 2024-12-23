<template>
	<view class="p-[16px] bg-white">
		<Description label="抽查对象" :value="detailInfo.nickName" />
		<Description label="抽查时间" :value="detailInfo.spotCheckStartTime" />
		<Description label="回复时间" :value="detailInfo.answerTime" />
		<Description label="位置地点">
			<template #value>
				<view class="flex justify-between">
					<view class="">
						{{detailInfo.address}}
					</view>
					<view class="text-[#0055ff] font-normal">
						<u-icon name="../../static/icon/guide.png" size="24" @click="state.toMap"></u-icon>
					</view>
				</view>
			</template>
		</Description>
		<Description label="抽查结果" bold>
			<template #value>
				<view class="font-normal">
					<up-radio-group v-model="form.rate" placement="row">
						<up-radio label="正常" name="1"></up-radio>
						<up-radio label="异常" name="0"></up-radio>
					</up-radio-group>
				</view>
			</template>
		</Description>
		<Description label="结果说明" bold>
			<template #value>
				<view class="font-normal">
					<up-textarea v-model="form.result" placeholder="请输入结果说明" count maxlength="200"></up-textarea>
				</view>
			</template>
		</Description>
		<view class="pt-[60px]">
			<up-button type="primary" text="评价" shape="square" @click=""></up-button>
		</view>
	</view>
</template>

<script setup>
	import Description from '@/components/Description';
	import {
		reactive
	} from 'vue';
	const form = reactive({
		rate: '1',
		result: ''
	})
</script>

<style>
</style>