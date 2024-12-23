<template>
	<view class="p-[16px] bg-white">
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="取保候审人" prop="applyType" borderBottom>
				<up-input v-model="form.applyType" readonly border="bottom"></up-input>
			</up-form-item>
			<up-form-item label="传唤时间" prop="callTime" borderBottom required>
				<up-datetime-picker hasInput v-model="form.callTime" title="传唤时间" mode="datetime"
					placeholder="请选择传唤时间"></up-datetime-picker>
			</up-form-item>
			<up-form-item label="传唤地点" prop="address" borderBottom required>
				<view class="flex-1" @click="form.address=3213">
					<up-input v-model="form.address" border="bottom" readonly placeholder="请选择省市区"
						suffixIcon="map-fill" style="pointer-events: none;"></up-input>
				</view>
			</up-form-item>
			<up-form-item label="传唤内容" prop="callContent" borderBottom required>
				<up-textarea v-model="form.callContent" placeholder="请输入传唤内容" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="图片" prop="filePathList" borderBottom>
				<Upload v-model="form.filePathList" />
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
	import Upload from '@/components/Upload';
	const form = reactive({
		applyType: '离开限制区域',
		callTime: null,
		endTime: null,
		name: '',
		genderName: '',
		address: '',
		phone: '',
		admin: '余飞',
		fileList: [{
			url: 'https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img',
		}]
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

<style lang="scss" scoped>
	:deep(.u-datetime-picker) {
		.u-border {
			border-style: unset;
			border-radius: 0px;
			border-bottom-style: solid;
		}
	}
</style>