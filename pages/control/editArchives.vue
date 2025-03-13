<template>
	<view class="p-[20px]">
		<view class="mb-[20px]">
			<up-steps :current="state.current">
				<up-steps-item title="基本信息"></up-steps-item>
				<up-steps-item title="活动区域设置"></up-steps-item>
				<up-steps-item title="同案人员"></up-steps-item>
			</up-steps>
		</view>
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<template v-if="state.current===0">
				<up-form-item label="取保候审人" prop="nickName" borderBottom required>
					<view class="read-text">
						{{form.nickName}}
					</view>
				</up-form-item>
				<up-form-item label="性别" prop="sex" borderBottom required>
					<up-radio-group v-model="form.sex" placement="row">
						<up-radio :customStyle="{marginBottom: '8px'}" label="男" :name="1">
						</up-radio>
						<up-radio :customStyle="{marginBottom: '8px'}" label="女" :name="0">
						</up-radio>
					</up-radio-group>
				</up-form-item>
				<up-form-item label="身份证号" prop="idNumber" borderBottom required>
					<up-input v-model="form.idNumber" placeholder="请输入身份证号" maxlength="18" border="bottom"
						type="number"></up-input>
				</up-form-item>
				<up-form-item label="手机号" prop="userPhone" borderBottom required>
					<up-input v-model="form.userPhone" placeholder="请输入手机号" maxlength="11" border="bottom"
						type="number"></up-input>
				</up-form-item>
				<up-form-item label="居住地点" prop="address" borderBottom required>
					<view class="flex-1" @click="cityPickerRef.show()">
						<up-input v-model="form.address" suffixIcon="arrow-right" placeholder="请选择居住地点" readonly
							border="bottom" style="pointer-events: none;"></up-input>
					</view>
				</up-form-item>
				<up-form-item label="保证方式" prop="guaranteeMethod" borderBottom required>
					<up-radio-group v-model="form.guaranteeMethod" placement="row">
						<up-radio :customStyle="{marginBottom: '8px'}" label="保证人担保" :name="0">
						</up-radio>
						<up-radio :customStyle="{marginBottom: '8px'}" label="保证金担保" :name="1">
						</up-radio>
					</up-radio-group>
				</up-form-item>
				<up-form-item label="保证人" prop="guaranteeName" borderBottom required v-if="!form.guaranteeMethod">
					<up-input v-model="form.guaranteeName" placeholder="请输入保证人姓名" maxlength="20"
						border="bottom"></up-input>
				</up-form-item>
				<up-form-item label="保证人联系电话" prop="guaranteePhone" borderBottom required v-if="!form.guaranteeMethod">
					<up-input v-model="form.guaranteePhone" placeholder="请输入保证人联系电话" maxlength="11" border="bottom"
						type="number"></up-input>
				</up-form-item>
				<up-form-item label="执行民警" prop="policeUserName" borderBottom>
					<view class="read-text">
						{{form.policeUserName}}
					</view>
				</up-form-item>
				<up-form-item label="检查官" prop="procuratorUserName" borderBottom>
					<view class="read-text">
						{{form.procuratorUserName}}
					</view>
				</up-form-item>
				<up-form-item label="罪名" prop="accusationName" borderBottom required>
					<view class="flex-1" @click="state.selectCrime">
						<up-textarea v-model="form.accusationName" suffixIcon="arrow-right" placeholder="请选择罪名" readonly
							autoHeight style="pointer-events: none;"></up-textarea>
					</view>
				</up-form-item>
				<up-form-item label="决定机关" prop="unitName" borderBottom>
					<view class="read-text">
						{{form.unitName}}
					</view>
				</up-form-item>
				<up-form-item label="取保候审开始时间" prop="awaitTrialStartTime1" borderBottom>
					<up-datetime-picker hasInput v-model="form.awaitTrialStartTime1"
						@click="state.setDefault(form.awaitTrialStartTime1,0)" ref="dateRef" title="开始时间" mode="date"
						@confirm="formRef.validateField('awaitTrialStartTime1')"
						placeholder="请选择开始时间"></up-datetime-picker>
				</up-form-item>
				<up-form-item label="取保候审结束时间" prop="awaitTrialEndTime1" borderBottom>
					<up-datetime-picker hasInput v-model="form.awaitTrialEndTime1" title="结束时间" ref="dateRef1"
						mode="date" placeholder="请选择结束时间" @confirm="state.selectDate"
						@click="state.setDefault(form.awaitTrialEndTime1,1)"></up-datetime-picker>
				</up-form-item>
				<up-form-item label="手机APP定位的频率（分钟）" prop="positionFrequency" borderBottom>
					<up-input v-model="form.positionFrequency" placeholder="请输入30-60的正整数" maxlength="2" border="bottom"
						type="number"></up-input>
				</up-form-item>
			</template>
			<template v-if="state.current==1">
				<up-form-item label="可活动区域" prop="nickName" borderBottom>
					<view class="w-full">
						<view class="w-[90%] flex" v-for="(item,index) in state.activityAreaList" :key="index">
							<areaItem placeholder="请选择可活动区域" @change="state.changeArea($event,item)"
								v-model:value="item.areaList" :defaultlabel="item.address" />
							<up-icon name="minus-circle-fill" color="red" size="20" v-if="index"
								@click="state.deleteAreaList(0,index)"></up-icon>
						</view>
						<up-button type="primary" size="small" style="width: 50px;margin: 10px;" text="添加"
							@click="state.activityAreaList.push({areaList:[11, 1101, 110101]})"></up-button>
					</view>
				</up-form-item>
				<up-form-item label="禁入区域" prop="nickName" borderBottom>
					<view class="w-full">
						<view class="w-[90%] flex" v-for="(item,index) in state.stopAreaList" :key="index">
							<areaItem placeholder="请选择禁入区域" @change="state.changeArea($event,item)"
								v-model:value="item.areaList" :defaultlabel="item.address" />
							<up-icon name="minus-circle-fill" color="red" size="20" v-if="index"
								@click="state.deleteAreaList(1,index)"></up-icon>
						</view>
						<up-button type="primary" size="small" style="width: 50px;margin: 10px;" text="添加"
							@click="state.stopAreaList.push({areaList:[11, 1101, 110101]})"></up-button>
					</view>
				</up-form-item>
			</template>
			<template v-if="state.current==2">
				<view v-for="(item,index) in form.accompliceList" :key="index"
					class="flex m-[10px] justify-between rounded-[8px] bg-white overflow-hidden">
					<view class="flex p-[20px] gap-10">
						<image :src="BASE_FILE_URL+item.avatar" mode="" class="w-[60px] h-[60px] rounded-[6px]"></image>
						<view class="flex flex-col justify-between">
							<view class="">
								{{item.nickName}}
							</view>
							<view class="text-[13px] text-[#999]">
								{{item.accusationTypeStr}}
							</view>
							<view class="text-[13px] text-[#999]">
								{{item.idNumber}}
							</view>
						</view>
					</view>
					<view class="bg-[#f00] flex items-center justify-center text-white w-[50px]"
						@click="form.accompliceList.splice(index,1)">
						删除
					</view>
				</view>
				<view class="w-[300px] flex items-center justify-center  rounded-[6px]"
				style="border: 1px solid #999;height: 40px;margin: 0 auto;"
					@click="state.addNum">
					+添加
				</view>
			</template>
		</up-form>
		<view class="mt-[60px] w-full flex gap-20">
			<up-button type="primary" text="上一步" shape="square" @click="state.current--"
				v-if="state.current"></up-button>
			<up-button type="primary" :text="state.current<2?'下一步':'保存'" shape="square"
				@click="state.toNext"></up-button>
		</view>
		<mpvue-city-picker ref="cityPickerRef" :picker-value-default="state.cityPickerValueDefault" showArea
			@onConfirm="state.selectArea" />
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import {
		moment,
		getTimestamp
	} from '@/utils/day';
	import {
		onLoad,
		onShow,
		onUnload
	} from '@dcloudio/uni-app'
	import {
		BASE_FILE_URL
	} from '@/config'
	import mpvueCityPicker from '@/components/mpvue-citypicker/mpvueCityPicker.vue'
	import areaItem from './components/areaItem.vue';
	const dateRef = ref('')
	const dateRef1 = ref('')
	const formRef = ref('')
	const cityPickerRef = ref('')
	const form = reactive({
		nickName: '',
		sex: '',
		accusationName: '',
		accusationIdList: [],
		idNumber: '',
		userPhone: '',
		guaranteeMethod: '',
		guaranteeName: '',
		guaranteePhone: '',
		awaitTrialStartTime1: null,
		awaitTrialStartTime: null,
		awaitTrialEndTime1: null,
		awaitTrialEndTime: null,
		address: '',
		positionFrequency: '',
	})
	const state = reactive({
		show: false,
		current: 0,
		activityAreaList: [],
		stopAreaList: [],
		cityPickerValueDefault: [11, 1101, 110101],
		selectUser(item) {
			form.nickName = item.value[0].nickName
			form.userId = item.value[0].id
			formRef.value.validateField('nickName')
			state.show = false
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
		selectArea(item) {
			form.address = item.label
			form.provinceCode = item.provinceCode
			form.cityCode = item.cityCode
			form.areaCode = item.areaCode
		},
		selectDate() {
			formRef.value.validateField('awaitTrialEndTime1')
			if (form.awaitTrialStartTime1 > form.awaitTrialEndTime1) {
				setTimeout(() => {
					form.awaitTrialEndTime1 = null
				}, 100)
				uni.showToast({
					icon: 'none',
					title: '结束时间不能早于开始时间'
				})
			}
		},
		checkedArea() {
			for (let item of state.activityAreaList) {
				for (let etem of state.stopAreaList) {
					if (item.areaList[2] == etem.areaList[2])
						return true
				}
			}

		},
		async toNext() {
			console.log(form);
			const valid = await formRef.value.validate();
			if (valid) {
				//校验地址重复
				if (state.current == 1)
					if (state.checkedArea()) {
						uni.showToast({
							icon: 'none',
							title: '活动区域和禁入区域不能重复'
						})
						return
					}
				if (state.current != 2)
					state.current += 1
				else {
					console.log(form.awaitTrialStartTime1);
					form.awaitTrialStartTime = moment(form.awaitTrialStartTime1, 2)
					form.awaitTrialEndTime = moment(form.awaitTrialEndTime1, 2)
					form.awaitTrialAreaList = []
					state.activityAreaList.forEach(item => {
						if (item.address)
							form.awaitTrialAreaList.push({
								provinceCode: item.areaList[0],
								cityCode: item.areaList[1],
								areaCode: item.areaList[2],
								areaType: 0
							})
					})
					state.stopAreaList.forEach(item => {
						if (item.address)
							form.awaitTrialAreaList.push({
								provinceCode: item.areaList[0],
								cityCode: item.areaList[1],
								areaCode: item.areaList[2],
								areaType: 1
							})
					})
					const {
						retCode,
						retMessage
					} = await uni.Request.updateNoncustodialAccount(form)
					if (retCode == '000') {
						uni.showToast({
							icon: 'none',
							title: retMessage
						})
						uni.navigateBack()
					}
				}
			}
		},
		addNum() {
			uni.navigateTo({
				url: '/pages/control/co-officer'
			})
		},
		selectCrime() {
			uni.navigateTo({
				url: '/pages/control/crimeList'
			})
		},
		changeArea(address, item) {
			item.address = address
		},
		deleteAreaList(type, index) {
			if (type)
				state.stopAreaList.splice(index, 1)
			else
				state.activityAreaList.splice(index, 1)
		}
	})
	const rules = ref({
		sex: [{
			type: 'number',
			required: true,
			message: '请选择性别',
			trigger: ['blur', 'change'],
		}],
		idNumber: [{
			type: 'number',
			required: true,
			message: '请输入身份证号',
			trigger: ['blur', 'change'],
		}],
		userPhone: [{
			type: 'number',
			required: true,
			message: '请输入手机号',
			trigger: ['blur', 'change'],
		}],
		area: [{
			type: 'array',
			required: true,
			message: '请选择居住地点',
			trigger: ['blur', 'change'],
		}],
		guaranteeMethod: [{
			type: 'number',
			required: true,
			message: '请选择保证方式',
			trigger: ['blur', 'change'],
		}],
		accusationName: [{
			type: 'string',
			required: true,
			message: '请选择罪名',
			trigger: ['blur', 'change'],
		}],
		guaranteeName: [{
			type: 'string',
			required: true,
			message: '请输入保证人姓名',
			trigger: ['blur', 'change'],
		}],
		guaranteePhone: [{
			type: 'number',
			required: true,
			message: '请输入保证人联系电话',
			trigger: ['blur', 'change'],
		}],
		address: [{
			type: 'string',
			required: true,
			message: '请选择居住地点',
			trigger: ['blur', 'change'],
		}],
	})
	onShow(() => {
		uni.$on('getCrime', (data) => {
			if (data && data.length > 0) {
				form.accusationIdList = data.map(item => item.accusationId)
				form.accusationName = data.reduce((pre, curr) => {
					if (pre)
						return pre + '，' + curr.accusationName
					else
						return pre + curr.accusationName
				}, '')
			}
		})
		uni.$on('getAccomp', (data) => {
			if (data && data.length > 0)
				data.forEach(item => {
					if(!form.accompliceList) form.accompliceList=[]
					let index = form.accompliceList.findIndex(etem => etem.accompliceAccountId == item
						.accountId)
					if (index < 0) {
						item.accompliceAccountId = item.accountId
						item.accusationTypeStr = item.accusationStr
						form.accompliceList.push(item)
					}

				})
		})
	})
	onLoad(async (option) => {
		const {
			retCode,
			result
		} = await uni.Request.getNonCustodialAccountInfo({
			accountId: option.id
		})
		if (retCode == '000') {
			Object.assign(form, result)
			state.cityPickerValueDefault = [result.provinceCode, result.cityCode, result.areaCode]
			form.address = result.provinceName + '-' + result.cityName + '-' + result.areaName
			form.awaitTrialStartTime1 = new Date(form.awaitTrialStartTime).getTime()
			form.awaitTrialEndTime1 = new Date(form.awaitTrialEndTime).getTime()
			state.activityAreaList = form.awaitTrialAreaList.map(item => {
				if (item.areaType) {
					item.areaList = [item.provinceCode, item.cityCode, item.areaCode]
					return item
				}
			})
			state.stopAreaList = form.awaitTrialAreaList.map(item => {
				if (!item.areaType) {
					item.areaList = [item.provinceCode, item.cityCode, item.areaCode]
					return item
				}
			})
			state.activityAreaList = state.activityAreaList.filter(item => item)
			state.stopAreaList = state.stopAreaList.filter(item => item)
			if (!state.activityAreaList.length)
				state.activityAreaList = [{
					areaList: [11, 1101, 110101]
				}]
			console.log(state.activityAreaList,32323);
			if (!state.stopAreaList.length)
				state.stopAreaList = [{
					areaList: [11, 1101, 110101]
				}]
		}
	})
	onUnload(() => {
		// 移除监听事件
		uni.$off('getCrime');
		uni.$off('getAccomp');
	})
</script>


<style scoped>
	.read-text {
		margin-top: 10px;
		color: #999;
	}
	:deep(.u-textarea){
		background-color: transparent;
	}
</style>