<template>
	<view class="p-[16px] bg-white">
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="申请类型" prop="applyTypeName" borderBottom>
				<up-input v-model="form.applyTypeName" readonly border="bottom"></up-input>
			</up-form-item>
			<up-form-item label="开始时间" prop="leaveStartTime" borderBottom required>
				<up-datetime-picker hasInput v-model="form.leaveStartTime" @click="state.setDefault(form.leaveStartTime,0)" ref="dateRef"
					title="开始时间" mode="datetime" placeholder="请选择开始时间"></up-datetime-picker>
			</up-form-item>
			<up-form-item label="结束时间" prop="leaveEndTime" borderBottom required>
				<up-datetime-picker hasInput v-model="form.leaveEndTime" title="结束时间" ref="dateRef1" mode="datetime"
					placeholder="请选择结束时间" @click="state.setDefault(form.leaveEndTime,1)"></up-datetime-picker>
			</up-form-item>
			<up-form-item label="目的地" prop="genderName" borderBottom required>
				<view class="flex-1" @click="form.toMap">
					<up-input v-model="form.genderName" border="bottom" readonly placeholder="请选择省市区"
						style="pointer-events: none;" suffixIcon="map-fill"></up-input>
					<up-input v-model="form.address" border="bottom" maxlength="100" placeholder="请输入详细地址"></up-input>
				</view>
			</up-form-item>
			<up-form-item label="请假事由" prop="leaveReason" borderBottom required>
				<up-textarea v-model="form.leaveReason" placeholder="请输入请假事由" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="审批人" prop="applyType" borderBottom required>
				<view class="my-[10px]">
					{{form.admin}}
				</view>
			</up-form-item>
		</up-form>
		<view class="mt-[60px] w-full">
			<up-button type="primary" text="发起申请" shape="square" @click="state.onSubmit"></up-button>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import {
		onShow
	} from '@dcloudio/uni-app'
	import {
		moment,
		getTimestamp
	} from '@/utils/day';
	const form = reactive({
		applyType: '0',
		applyTypeName: '离开限制区域',
		leaveStartTime: null,
		leaveEndTime: null,
		address: '',
		admin: '余飞',
		toMap() {
			uni.navigateTo({
				url: '/pages/map/search'
			})
		}
	})
	const dateRef = ref('')
	const dateRef1 = ref('')
	const state = reactive({
		onSubmit() {
			console.log(datePicker.value.innerValue);
			console.log(form);
		},
		setDefault(value, type) {
			if (value)
				return
			if (type) {
				dateRef1.value.updateColumnValue(moment(undefined, 2))
				dateRef1.value.innerValue = getTimestamp()
			} else {
			dateRef.value.updateColumnValue(moment(undefined, 2))
			dateRef.value.innerValue = getTimestamp()
			}
		},
	})
	const rules = ref({
		applyType: [{
			type: 'string',
			required: true,
			message: '请选择请假类型',
			trigger: ['blur', 'change'],
		}, ],
		leaveStartTime: [{
			type: 'string',
			required: true,
			message: '请选择开始时间',
			trigger: ['blur', 'change'],
		}, ],
		leaveEndTime: [{
			type: 'string',
			required: true,
			message: '请选择结束时间',
			trigger: ['blur', 'change'],
		}, ],
	})
	// onShow(() => {
	// 	console.log(new Date().getTime(),datePicker.value);
	// 	setTimeout(()=>{
	// 		datePicker.value.innerValue = new Date().getTime()
	// 	},500)
	// })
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