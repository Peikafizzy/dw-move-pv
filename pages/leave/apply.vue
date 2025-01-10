<template>
	<view class="p-[16px] bg-white">
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="申请类型" prop="applyTypeName" borderBottom>
				<up-input v-model="form.applyTypeName" readonly border="bottom"></up-input>
			</up-form-item>
			<up-form-item label="开始时间" prop="leaveStartTime1" borderBottom required>
				<up-datetime-picker hasInput v-model="form.leaveStartTime1"
					@click="state.setDefault(form.leaveStartTime1,0)" ref="dateRef" title="开始时间" mode="datetime"
					@confirm="formRef.validateField('leaveStartTime1')" placeholder="请选择开始时间"></up-datetime-picker>
			</up-form-item>
			<up-form-item label="结束时间" prop="leaveEndTime1" borderBottom required>
				<up-datetime-picker hasInput v-model="form.leaveEndTime1" title="结束时间" ref="dateRef1" mode="datetime"
					placeholder="请选择结束时间" @confirm="state.selectDate"
					@click="state.setDefault(form.leaveEndTime1,1)"></up-datetime-picker>
			</up-form-item>
			<up-form-item label="目的地" prop="area" borderBottom required>
				<view class="flex-1">
					<view class="flex">
						<AreaPicker v-model:value="form.area" suffixIcon="" placeholder="请选择目的地"
							@onSelect="formRef.validateField('area')" />
						<up-icon name="map-fill" @click="state.toMap()"></up-icon>
					</view>
					<up-input v-model="form.address" border="bottom" maxlength="100" placeholder="请输入详细地址"></up-input>
				</view>
			</up-form-item>
			<up-form-item label="请假事由" prop="leaveReason" borderBottom required>
				<up-textarea v-model="form.leaveReason" placeholder="请输入请假事由" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="审批人" prop="auditId" borderBottom required>
				<view class="my-[10px]" v-if="form.auditId">
					{{form.auditName +' (民警)'}}
				</view>
				<view class="my-[10px]" v-else>
					--
				</view>
			</up-form-item>
		</up-form>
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
		onShow
	} from '@dcloudio/uni-app'
	import {
		moment,
		getTimestamp
	} from '@/utils/day';
	import {
		getAddressByCoordinate
	} from '@/utils/tools'
	import eventBus from '@/utils/eventBus'
	import AreaPicker from '@/components/AreaPicker';
	const form = reactive({
		applyType: '0',
		applyTypeName: '离开限制区域',
		leaveStartTime1: null,
		leaveEndTime1: null,
		area: [],
		leaveReason: '',
		address: '',
		auditId: '',
		auditName: ''
	})
	const dateRef = ref('')
	const dateRef1 = ref('')
	const formRef = ref('')
	const state = reactive({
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
		selectDate() {
			formRef.value.validateField('leaveEndTime1')
			if (form.leaveStartTime1 > form.leaveEndTime1) {
				setTimeout(() => {
					form.leaveEndTime1 = null
				}, 100)
				uni.showToast({
					icon: 'none',
					title: '结束时间不能早于开始时间'
				})
			}
		},
		toMap() {
			uni.navigateTo({
				url: '/pages/map/search'
			})
		}
	})
	const rules = ref({
		applyType: [{
			type: 'string',
			required: true,
			message: '请选择请假类型',
			trigger: ['blur', 'change'],
		}, ],
		leaveStartTime1: [{
			type: 'date',
			required: true,
			message: '请选择开始时间',
			trigger: ['blur', 'change'],
		}, ],
		leaveEndTime1: [{
			type: 'date',
			required: true,
			message: '请选择结束时间',
			trigger: ['blur', 'change'],
		}, ],
		area: [{
			type: 'array',
			required: true,
			message: '请选择目的地',
			trigger: ['blur', 'change'],
		}, ],
		address: [{
			type: 'string',
			required: true,
			message: '请输入详细地址',
			trigger: ['blur', 'change'],
		}, ],
		leaveReason: [{
			type: 'string',
			required: true,
			message: '请输入请假事由',
			trigger: ['blur', 'change'],
		}, ],
		auditId: [{
			type: 'string',
			required: true,
			message: '请选择审批人',
			trigger: ['blur', 'change'],
		}],
	})
	const onSubmit = async () => {
		console.log(form);
		const valid = await formRef.value.validate();
		if (valid) {
			form.provinceCode = form.area[0].districtCode
			form.cityCode = form.area[1].districtCode
			form.areaCode = form.area[2].districtCode
			form.leaveStartTime = moment(form.leaveStartTime1, 7)
			form.leaveEndTime = moment(form.leaveEndTime1, 7)
			const {
				retCode,
				retMessage
			} = await uni.Request.leaveSubmit(form)
			if (retCode == '000') {
				uni.showToast({
					icon: 'none',
					title: retMessage
				})
				uni.navigateBack()
			}
		}
	}
	onShow(async () => {
		const {
			retCode,
			result
		} = await uni.Request.listChargeUserByAccountId()
		if (retCode == '000') {
			console.log(result,111);
			form.auditName = result.filter(item => !item.job)[0].nickname
			form.auditId = result.filter(item => !item.job)[0].userId
			console.log(form.auditName,111);
		}
		eventBus.on('selectArea', (res) => {
			form.address = res.province + res.city + res.district + res.name
			let lon = res.location.split(',')
			form.positionX = lon[0]
			form.positionY = lon[1]
		});
		let data = await getAddressByCoordinate({
			latitude: form.positionY,
			longitude: form.positionX
		})
		let res = await uni.Request.getAreaAndParentArea({
			districtCode: data.addressComponent.adcode
		})
		if(res.retCode=='000'){
			form.area = res.result.reverse()
			console.log(888,res.result);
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
