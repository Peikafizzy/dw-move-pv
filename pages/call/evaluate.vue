<template>
	<view class="p-[16px] bg-white">
		<Description label="取保候审人" :value="detailInfo.nickName" />
		<Description label="传唤时间" :value="detailInfo.callTime" />
		<Description label="评分">
			<template #value>
				<view class="font-normal">
					<up-radio-group v-model="form.score" placement="row">
						<up-radio :label="'+'+score" :name="score"></up-radio>
						<up-radio :label="-score" :name="-score"></up-radio>
					</up-radio-group>
				</view>
			</template>
		</Description>
		<Description label="评分说明">
			<template #value>
				<view class="font-normal">
					<up-textarea v-model="form.scoreDescription" placeholder="请输入评分说明" count
						maxlength="200"></up-textarea>
				</view>
			</template>
		</Description>
		<view class="pt-[60px]">
			<up-button type="primary" text="评价" shape="square" @click="onSubmit"></up-button>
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
	import Description from '@/components/Description';
	const detailInfo = ref('')
	const score = ref(0)
	const form = reactive({
		callRecordId: '',
		score: undefined,
		scoreDescription: ''
	})
	const onSubmit = async() => {
		// const {
		// 	retCode,
		// 	result
		// } = await uni.Request.callAppraise(form)
		// if (retCode == '000') {
		// 	uni.showToast({
		// 		icon: 'none',
		// 		title: '操作成功'
		// 	})
			uni.redirectTo({
				url: '/pages/call/detail?id=' + form.callRecordId
			})
		// }
	}
	onLoad(async (e) => {
		form.callRecordId = e.id
		const {
			retCode,
			result
		} = await uni.Request.callDetail({
			callRecordId: e.id
		})
		if (retCode == '000')
			detailInfo.value = result
		const res = await uni.Request.scoreRule({
			scoreRuleId: '7'
		})
		if (res.retCode == '000') {
			score.value = res.result.score + ''
			setTimeout(() => {
				form.score = score.value
			}, 100)
		}
	})
</script>

<style scoped>
	:deep(.u-radio-group--row) {
		gap: 50px !important;
	}
</style>