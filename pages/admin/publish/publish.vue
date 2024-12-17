<template>
	<view class="p-[16px] bg-white">
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="标题" prop="applyType" borderBottom required>
				<up-input v-model="form.applyType" maxlength="50" border="bottom" placeholder="请输入任务标题"></up-input>
			</up-form-item>
			<up-form-item label="任务详情" prop="address" borderBottom required>
				<up-textarea v-model="form.address" placeholder="请输入任务详情" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="目的地" prop="genderName" borderBottom required>
				<view class="flex-1" @click="form.genderName=3213">
					<up-input v-model="form.genderName" border="bottom" readonly placeholder="请选择省市区"
						suffixIcon="arrow-right" style="pointer-events: none;"></up-input>
				</view>
			</up-form-item>
			<up-form-item label="截止时间" prop="beginTime" borderBottom required>
				<up-datetime-picker hasInput v-model="form.beginTime" title="截止时间" mode="datetime"
					placeholder="请选择截止时间"></up-datetime-picker>
			</up-form-item>
			<up-form-item label="激励分值" prop="score" borderBottom required>
				<up-input v-model="form.score" @blur="checkValue" type="digit" border="bottom"
					placeholder="请输入激励分值" ></up-input>
			</up-form-item>
		</up-form>
		<view class="mt-[60px] w-full">
			<up-button type="primary" text="发起申请" shape="square" @click=""></up-button>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	const form = reactive({
		applyType: '离开限制区域',
		beginTime: null,
		endTime: null,
		name: '',
		genderName: '',
		score: undefined,
		address: '',
		phone: '',
		admin: '余飞'
	})
	const rules = ref({
		phone: [{
			type: 'string',
			required: true,
			message: '请输入用户名/手机号',
			trigger: ['blur', 'change'],
		}, ],
		beginTime: [{
			type: 'string',
			required: true,
			message: '请输入用户名/手机号',
			trigger: ['blur', 'change'],
		}, ],
		endTime: [{
			type: 'string',
			required: true,
			message: '请输入用户名/手机号',
			trigger: ['blur', 'change'],
		}, ],
	})
	const checkValue = (value) => {
		if (value < 1) {
			form.score = 1
			return
		}
		form.score= Math.round(value.replace(/^0+/, '')) 
	}
</script>

<style lang="scss" scoped>
	:deep(.u-datetime-picker) {
		.u-border {
			border-style: unset;
			border-radius: 0px;
			border-bottom-style: solid;
		}
	}
</style>