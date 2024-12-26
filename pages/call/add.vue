<template>
	<view class="p-[16px] bg-white">
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="取保候审人" prop="applyType" borderBottom>
				<view class="flex-1" @click="state.show=true">
					<up-input v-model="form.applyType" readonly border="bottom"
						style="pointer-events: none;"></up-input>
				</view>
			</up-form-item>
			<up-form-item label="传唤时间" prop="callTime" borderBottom required>
				<up-datetime-picker hasInput v-model="form.callTime" title="传唤时间" mode="datetime"
					@click="state.setDefault(form.callTime,1)" ref="dateRef" placeholder="请选择传唤时间"></up-datetime-picker>
			</up-form-item>
			<up-form-item label="传唤地点" prop="address" borderBottom required>
				<view class="flex-1" @click="form.address=3213">
					<up-input v-model="form.address" border="bottom" readonly placeholder="请选择省市区" suffixIcon="map-fill"
						style="pointer-events: none;"></up-input>
				</view>
			</up-form-item>
			<up-form-item label="传唤内容" prop="callContent" borderBottom required>
				<up-textarea v-model="form.callContent" placeholder="请输入传唤内容" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="图片" prop="filePathList" borderBottom>
				<Upload v-model="form.filePathList" />
			</up-form-item>
		</up-form>
		<up-picker :show="state.show" :columns="state.userList" @cancel="state.show=false"
			@confirm="state.selectUser"></up-picker>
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
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import {
		moment,
		getTimestamp
	} from '@/utils/day';
	import Upload from '@/components/Upload';
	const dateRef = ref('')
	const state = reactive({
		userList: [
			[{
					"id": "4",
					"accountId": "4",
					"label": "杨进强",
					"avatar": null,
					"accusationId": "1,2",
					"accusationTypeStr": "罪名1；罪名2",
					"policeUserId": null,
					"procuratorUserId": null,
					"idNumber": "350583200010144919",
					"score": -5,
					"remainDayNum": 0
				},
				{
					"id": "5",
					"accountId": "5",
					"label": "非羁押用户2",
					"avatar": "头像2",
					"accusationId": "1,2",
					"accusationTypeStr": "罪名1；罪名2",
					"policeUserId": null,
					"procuratorUserId": null,
					"idNumber": "身份证号2",
					"score": -4,
					"remainDayNum": 0
				},
				{
					"id": "41",
					"accountId": "41",
					"label": "非羁押用户1",
					"avatar": "头像1",
					"accusationId": "1,2",
					"accusationTypeStr": "罪名1；罪名2",
					"policeUserId": null,
					"procuratorUserId": null,
					"idNumber": "身份证号1",
					"score": -10,
					"remainDayNum": 0
				}
			]
		],
		show: false,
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
		selectUser() {

		}
	})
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
	onLoad(async () => {
		const {
			retCode,
			result
		} = await uni.Request.listByChargeUserId()
		if (retCode == '000') {

			let userList = result.map(item => {
				return {
					id: item.userId,
					label: item.nickName
				}
			})
			state.userList = [userList]
			console.log(state.userList);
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