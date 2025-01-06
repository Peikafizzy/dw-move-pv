<template>
	<view class="p-[16px] bg-white">
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="取保候审人" prop="nickName" borderBottom required>
				<view class="flex-1" @click="state.show=true">
					<up-input v-model="form.nickName" placeholder="请选择取保候审人" readonly border="bottom"
						style="pointer-events: none;"></up-input>
				</view>
			</up-form-item>
			<up-form-item label="传唤时间" prop="callTime1" borderBottom required>
				<up-datetime-picker hasInput v-model="form.callTime1" title="传唤时间" mode="datetime"
					@confirm="state.selectDate" @click="state.setDefault(form.callTime1)" ref="dateRef"
					placeholder="请选择传唤时间"></up-datetime-picker>
			</up-form-item>
			<up-form-item label="传唤地点" prop="address" borderBottom required>
				<view class="flex-1" @click="state.toMap">
					<up-input v-model="form.address" border="bottom" readonly placeholder="请选择传唤地点"
						suffixIcon="map-fill" style="pointer-events: none;"></up-input>
				</view>
			</up-form-item>
			<up-form-item label="传唤内容" prop="callContent" borderBottom required>
				<up-textarea v-model="form.callContent" placeholder="请输入传唤内容" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="图片" prop="filePathList" borderBottom>
				<Upload v-model:value="form.filePathList" :max="3" :pathType="1" />
			</up-form-item>
		</up-form>
		<up-picker :show="state.show" :columns="state.userList" keyName="nickName" @cancel="state.show=false"
			@confirm="state.selectUser"></up-picker>
		<view class="mt-[60px] w-full">
			<up-button type="primary" text="发起申请" shape="square" @click="onSubmit"></up-button>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import {
		onLoad,
		onShow
	} from '@dcloudio/uni-app'
	import {
		moment,
		getTimestamp
	} from '@/utils/day';
	import eventBus from '@/utils/eventBus'
	import Upload from '@/components/Upload';
	const dateRef = ref('')
	const formRef = ref('')
	const state = reactive({
		show: false,
		userList: [],
		setDefault(value) {
			if (value)
				return
			dateRef.value.updateColumnValue(moment(undefined, 2))
			dateRef.value.innerValue = getTimestamp()
		},
		selectUser(item) {
			form.nickName = item.value[0].nickName
			form.userId = item.value[0].id
			formRef.value.validateField('nickName')
			state.show = false
			console.log(item);
		},
		selectDate() {
			formRef.value.validateField('callTime1')
			if (form.callTime1 < new Date().getTime()) {
				setTimeout(() => {
					form.callTime1 = null
				}, 100)
				uni.showToast({
					icon: 'none',
					title: '传唤时间不能早于当前时间'
				})
			}
		},
		toMap() {
			uni.navigateTo({
				url: '/pages/map/search'
			})
		}
	})
	const form = reactive({
		nickName: '',
		callTime1: null,
		callTime: null,
		address: '',
		positionX: '',
		positionY: '',
		callContent: '',
		filePathList: []
	})
	const rules = ref({
		nickName: [{
			type: 'string',
			required: true,
			message: '请选择取保候审人',
			trigger: ['blur', 'change'],
		}],
		callTime1: [{
			type: 'date',
			required: true,
			message: '请选择传唤时间',
			trigger: ['blur', 'change'],
		}],
		address: [{
			type: 'string',
			required: true,
			message: '请选择传唤地点',
			trigger: ['blur', 'change'],
		}],
		callContent: [{
			type: 'string',
			required: true,
			message: '请输入传唤内容',
			trigger: ['blur', 'change'],
		}],
	})
	const onSubmit = async () => {
		console.log(form);
		const valid = await formRef.value.validate();
		if (valid) {
			form.callTime = moment(form.callTime1, 7)
			const {
				retCode,
				retMessage
			} = await uni.Request.createCall(form)
			if (retCode == '000') {
				uni.showToast({
					icon: 'none',
					title: retMessage
				})
				uni.navigateBack()
			}
		}
	}
	onShow(() => {
		eventBus.on('selectArea', (res) => {
			form.address = res.province + res.city + res.district + res.name
			let lon = res.location.split(',')
			form.positionX = lon[0]
			form.positionY = lon[1]
		});
	})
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
			state.userList = [userList]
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