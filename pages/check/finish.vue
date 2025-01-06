<template>
	<view class="p-[16px] bg-white">
		<Description label="抽查对象" :value="detailInfo.nickName" />
		<Description label="抽查时间" :value="detailInfo.spotCheckStartTime" />
		<Description label="回复时间" :value="detailInfo.answerTime||'--'" />
		<Description label="位置地点">
			<template #value>
				<view class="flex justify-between">
					<view class="">
						{{detailInfo.address||'--'}}
					</view>
					<view class="text-[#0055ff] font-normal" v-if="detailInfo.positionX">
						<u-icon name="../../static/icon/guide.png" size="24" @click="toMap"></u-icon>
					</view>
				</view>
			</template>
		</Description>
		<Description label="抽查结果" bold>
			<template #value>
				<view class="font-normal">
					<up-radio-group v-model="form.spotCheckResult" placement="row">
						<up-radio label="正常" name="1"></up-radio>
						<up-radio label="异常" name="0"></up-radio>
					</up-radio-group>
				</view>
			</template>
		</Description>
		<Description label="结果说明" bold>
			<template #value>
				<view class="font-normal">
					<up-textarea v-model="form.description" placeholder="请输入结果说明" count maxlength="200"></up-textarea>
				</view>
			</template>
		</Description>
		<view class="pt-[60px]">
			<up-button type="primary" text="评价" shape="square" @click="onSubmit"></up-button>
		</view>
	</view>
</template>

<script setup>
	import Description from '@/components/Description';
	import {
		reactive,
		ref
	} from 'vue';
	import {
		onLoad
	} from '@dcloudio/uni-app'
	const detailInfo = ref({})
	const form = reactive({
		spotCheckRecordId: '',
		spotCheckResult: '1',
		description: ''
	})
	const onSubmit = async () => {
		const {
			retCode,
			result
		} = await uni.Request.endCheck(form)
		if (retCode == '000')
			uni.navigateBack({
				delta: 1
			})
	}
	const toMap = ()=> {
		uni.navigateTo({
			url: `/pages/map/index?longitude=${detailInfo.value.positionX}&latitude=${detailInfo.value.positionY}`
		})
	}
	onLoad(async (e) => {
		form.spotCheckRecordId = e.id
		const {
			retCode,
			result
		} = await uni.Request.checkDetail({
			spotCheckRecordId: e.id
		})
		if (retCode == '000')
			detailInfo.value = result
	})
</script>

<style>
</style>