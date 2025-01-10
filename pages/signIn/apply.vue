<template>
	<view class="p-[16px] bg-white">
		<Description label="签到时间" value="2024/11/11 11/11" />
		<Description label="异常类型" value="定位异常" />
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="申诉原因" prop="appealReason" borderBottom required>
				<up-textarea v-model="form.appealReason" placeholder="请输入申诉原因" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="审批人" prop="auditName" borderBottom required>
				<view class="" v-if="form.auditName">
					{{form.auditName}} (民警)
				</view>
			</up-form-item>
		</up-form>
		<view class="mt-[60px] ">
			<up-button type="primary" text="发起申诉" shape="square" @click="onSubmit"></up-button>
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
	const form = reactive({
		signRecordId: '',
		exceptionType: '0',
		approvalAccountId: '',
		auditName: '',
		appealReason: ''
	})
	const formRef = ref('')
	const rules = ref({
		appealReason: [{
			type: 'string',
			required: true,
			message: '请输入申诉原因',
			trigger: ['blur', 'change'],
		}, ],
		auditName: [{
			type: 'string',
			required: true,
			message: '请选择审批人',
			trigger: ['blur', 'change'],
		}, ],
	})
	const onSubmit = async () => {
		const vaild = await formRef.value.validate()
		if (vaild) {
			const {
				retCode,
				retMessage
			} = await uni.Request.saveSignAppeal(form)
			if (retCode == '000') {
				uni.navigateBack()
				uni.showToast({
					icon: 'none',
					title: retMessage
				})
			}
		}
	}
	onLoad(async (e) => {
		form.signRecordId = e.id
		const {
			retCode,
			result
		} = await uni.Request.getPoliceInfo()
		if (retCode == '000') {
			form.auditName = result.approvalName
			form.approvalAccountId = result.approvalAccountId
		}
	})
</script>

<style>
</style>