<template>
	<view class="p-[16px] bg-white">
		<Description label="签到时间" value="2024/11/11 11/11" />
		<Description label="异常类型" value="定位异常" />
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="申诉原因" prop="opinion" borderBottom required>
				<up-textarea v-model="form.opinion" placeholder="请输入申诉原因" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="审批人" prop="genderName" borderBottom required>
				<view class="">
					张三
				</view>
			</up-form-item>
		</up-form>
		<view class="mt-[60px] ">
				<up-button type="primary" text="发起申诉" shape="square" @click=""></up-button>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import Description from '@/components/Description';
	const form = reactive({
		opinion: ''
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
</script>

<style>
</style>