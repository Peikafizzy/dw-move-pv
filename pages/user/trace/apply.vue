<template>
	<view class="p-[16px] bg-white">
		<Description label="申诉事件" :value="form.appealEvent" />
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="申诉原因" prop="appealReason" borderBottom required>
				<up-textarea v-model="form.appealReason" placeholder="请输入申诉原因" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="图片" prop="pic" borderBottom>
				<Upload v-model:value="form.filePathList" :max="6" :pathType="4" />
			</up-form-item>
			<up-form-item label="审批人" prop="auditName" borderBottom required>
				<view class="" v-if="form.auditName">
					{{form.auditName}} (民警)
				</view>
			</up-form-item>
		</up-form>
		<view class="mt-[60px] w-full">
			<up-button type="primary" text="提交" shape="square" @click="onSubmit"></up-button>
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
	import Upload from '@/components/Upload';
	import Description from '@/components/Description';
	const formRef = ref('')
	const form = reactive({
		appealEvent: '',
		alarmRecordId: '',
		auditName: '',
		auditId: '',
		filePathList: []
	})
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
			} = await uni.Request.saveAppeal(form)
			if (retCode == '000') {
				uni.showToast({
					icon: 'none',
					title: retMessage
				})
				uni.navigateBack()
			}
		}
	}
	onLoad(async (e) => {
		form.appealEvent = e.event
		form.alarmRecordId = e.id
		const {
			retCode,
			result
		} = await uni.Request.getPoliceInfo()
		if (retCode == '000') {
			form.auditName = result.approvalName
			form.auditId = result.approvalAccountId
		}
	})
</script>

<style>
</style>