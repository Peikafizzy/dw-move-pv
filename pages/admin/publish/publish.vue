<template>
	<view class="p-[16px] bg-white">
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="标题" prop="title" borderBottom required>
				<up-input v-model="form.title" maxlength="50" border="bottom" placeholder="请输入任务标题"></up-input>
			</up-form-item>
			<up-form-item label="任务详情" prop="taskDetail" borderBottom required>
				<up-textarea v-model="form.taskDetail" placeholder="请输入任务详情" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="接收人" prop="receiveIds" borderBottom required>
				<g-picker v-model:value="form.receiveIds" :filter="{label: 'nickName' , value: 'id' }"
					:columns="state.userList" @confirm="state.vaildItem('receiveIds')" />
			</up-form-item>
			<up-form-item label="截止时间" prop="deadline1" borderBottom required>
				<up-datetime-picker hasInput v-model="form.deadline1" title="截止时间" ref="dateRef" mode="date"
					@click="state.setDefault(form.deadline1)" placeholder="请选择截止时间"
					@confirm="state.selectDate"></up-datetime-picker>
			</up-form-item>
			<up-form-item label="激励分值" prop="score" borderBottom required>
				<up-input v-model="form.score" @blur="checkValue" type="digit" border="bottom"
					placeholder="请输入激励分值"></up-input>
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
	import {
		moment,
		getTimestamp
	} from '@/utils/day';
	import GPicker from '@/components/GPicker';
	const formRef = ref('')
	const dateRef = ref('')
	const form = reactive({
		title: '',
		taskDetail: undefined,
		deadline1: null,
		score: undefined,
		receiveIds: undefined,
	})
	const state = reactive({
		userList: [],
		setDefault(value) {
			if (value)
				return
			dateRef.value.updateColumnValue(moment(undefined, 2))
			dateRef.value.innerValue = getTimestamp()
		},
		vaildItem(name) {
			formRef.value.validateField(name)
		},
		selectDate() {
			state.vaildItem('deadline1')
			if (form.deadline1 < new Date().getTime()) {
				setTimeout(() => {
					form.deadline1 = null
				}, 100)
				uni.showToast({
					icon: 'none',
					title: '截止时间不能早于当前时间'
				})
			}
		}
	})
	const rules = ref({
		title: [{
			type: 'string',
			required: true,
			message: '请输入标题',
			trigger: ['blur', 'change'],
		}, ],
		taskDetail: [{
			type: 'string',
			required: true,
			message: '请输入任务详情',
			trigger: ['blur', 'change'],
		}, ],
		score: [{
			type: 'number',
			required: true,
			message: '请输入激励分值',
			trigger: ['blur', 'change'],
		}],
		receiveIds: [{
			type: 'array',
			required: true,
			message: '请选择接收人',
			trigger: ['blur', 'change'],
		}],
		deadline1: [{
			type: 'date',
			required: true,
			message: '请选择截止时间',
			trigger: ['blur', 'change'],
		}, ],
	})
	const checkValue = (value) => {
		if (value < 1) {
			form.score = 1
			return
		}
		form.score = Math.round(value.replace(/^0+/, ''))
	}
	const onSubmit = async () => {
		console.log(form);
		const valid = await formRef.value.validate();
		if (valid) {
			form.deadline = moment(form.deadline1, 2)
			const {
				retCode,
				retMessage
			} = await uni.Request.insertTask(form)
			if (retCode === '000') {
				uni.showToast({
					icon: 'none',
					title: retMessage
				})
				uni.navigateBack()
			}
		}
	}
	onLoad(async () => {
		const {
			retCode,
			result
		} = await uni.Request.listByChargeUserId()
		if (retCode == '000') {
			let userList = result.map(item => {
				return {
					id: item.userId,
					nickName: item.nickName
				}
			})
			state.userList = userList
		}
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