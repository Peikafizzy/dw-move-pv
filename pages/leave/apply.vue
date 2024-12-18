<template>
	<view class="p-[16px] bg-white">
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="申请类型" prop="applyType" borderBottom>
				<up-input v-model="form.applyType" readonly border="bottom"></up-input>
			</up-form-item>
			<up-form-item label="开始时间" prop="beginTime" borderBottom required>
				<up-datetime-picker hasInput v-model="form.beginTime" title="开始时间" mode="datetime"
					placeholder="请选择开始时间"></up-datetime-picker>
			</up-form-item>
			<up-form-item label="结束时间" prop="endTime" borderBottom required>
				<up-datetime-picker hasInput v-model="form.endTime" title="结束时间" mode="datetime"
					placeholder="请选择结束时间"></up-datetime-picker>
			</up-form-item>
			<up-form-item label="目的地" prop="genderName" borderBottom required>
				<view class="flex-1" @click="form.toMap">
					<up-input v-model="form.genderName" border="bottom" readonly placeholder="请选择省市区" style="pointer-events: none;"  
						suffixIcon="map-fill"></up-input>
					<up-input v-model="form.address" border="bottom" maxlength="100" placeholder="请输入详细地址"></up-input>
				</view>
			</up-form-item>
			<up-form-item label="请假事由" prop="address" borderBottom required>
				<up-textarea v-model="form.address" placeholder="请输入请假事由" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="审批人" prop="applyType" borderBottom required>
				<view class="my-[10px]">
					{{form.admin}}
				</view>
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
		address: '',
		phone: '',
		admin: '余飞',
		toMap(){
			uni.navigateTo({
				url:'/pages/map/search'
			})
		}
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