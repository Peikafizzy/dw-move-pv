<template>
	<view class="py-[20px] px-[40px]">
		<view class="mb-[20px]">
			<up-steps :current="state.current">
				<up-steps-item title="手机验证"></up-steps-item>
				<up-steps-item title="设置密码"></up-steps-item>
				<up-steps-item title="完善信息"></up-steps-item>
			</up-steps>
		</view>
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="手机号" prop="userPhone" borderBottom required v-if="state.current =='0'">
				<up-input v-model="form.userPhone" border="bottom" type="number" maxlength="11"
					placeholder="请输入手机号"></up-input>
			</up-form-item>
			<up-form-item label="验证码" prop="smsVerifyCode" borderBottom required v-if="state.current =='0'">
				<up-input v-model="form.smsVerifyCode" border="bottom" type="number" placeholder="请输入验证码" maxlength="6">
					<template #suffix>
						<up-code :seconds="60" ref="uCodeRef" @change="codeChange"></up-code>
						<up-button plain @tap="getCode" :text="tips" type="primary" size="small"></up-button>
					</template>
				</up-input>
			</up-form-item>
			<up-form-item label="登录密码" prop="userPassword" borderBottom v-if="state.current =='1'">
				<up-input v-model="form.userPassword" type="number" border="bottom" :password="state.password"
					placeholder="密码长度6位纯数字" maxlength="6">
					<template #suffix v-if="form.userPassword">
						<u-icon v-if="!state.password" name="eye" size="20" @click="state.password=!state.password" />
						<u-icon v-if="state.password" name="eye-off" size="20"
							@click="state.password=!state.password" />
					</template>
				</up-input>
			</up-form-item>
			<up-form-item label="确认密码" prop="confirmPassword" borderBottom v-if="state.current =='1'">
				<up-input v-model="form.confirmPassword" type="number" border="bottom" :password="state.cpassword"
					placeholder="请输入确认密码" maxlength="6">
					<template #suffix v-if="form.confirmPassword">
						<u-icon v-if="!state.cpassword" name="eye" size="20"
							@click="state.cpassword=!state.cpassword" />
						<u-icon v-if="state.cpassword" name="eye-off" size="20"
							@click="state.cpassword=!state.cpassword" />
					</template>
				</up-input>
			</up-form-item>
			<template v-if="state.current=='2'">
				<view class="flex flex-col items-center">
					<UploadAvatar shape="square" class="my-[10px]" @upload="getAvatar" />
					<view class="text-[12px]">
						头像图片
					</view>
				</view>
				<up-form-item label="姓名" prop="nickName" borderBottom required>
					<up-input v-model="form.nickName" border="bottom" maxlength="20" placeholder="请输入姓名"></up-input>
				</up-form-item>
				<up-form-item label="性别" prop="sexName" borderBottom required @click="state.sexShow=true">
					<up-input v-model="form.sexName" border="bottom" placeholder="请选择性别" style="pointer-events: none;"
						readonly suffixIcon="arrow-right"></up-input>
				</up-form-item>
				<up-form-item label="身份证号" prop="idNumber" borderBottom required>
					<up-input v-model="form.idNumber" border="bottom" maxlength="18"
						placeholder="请输入身份证号"></up-input>
				</up-form-item>
				<up-form-item label="居住地点" prop="address" borderBottom required>
					<AreaPicker v-model:value="form.address" />
				</up-form-item>
				<up-form-item label="人脸采集" prop="faceAddress" borderBottom required labelPosition="left">
					<view class="text-[#00aaff]" @click="enterH5FaceVerify" v-if="!form.faceAddress">
						开始录入
					</view>
					<view class="text-[#00aaff]" v-else>
						录入完成
					</view>
				</up-form-item>
			</template>
		</up-form>
		<up-picker :show="state.sexShow" :columns="state.columns" keyName="label" @cancel="state.sexShow=false"
			@confirm="selectSex"></up-picker>

		<view class="my-[60px] flex justify-center">
			<view class="w-[250px]">
				<up-button type="primary" @click="onSubmit" shape="circle" v-if="state.current=='2'" :loading="state.loading">
					提交
				</up-button>
				<up-button type="primary" @click="onNext" shape="circle" v-else>
					下一步
				</up-button>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		matchMobile,
		matchPassword,
		matchIdNumber
	} from '@/utils/regExp.js'
	import AreaPicker from '@/components/AreaPicker';
	import UploadAvatar from '@/components/UploadAvatar';
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import {
		reactive,
		ref,
		computed
	} from 'vue';
	// #ifndef H5
	const h5FaceVerifyPlugin = uni.requireNativePlugin('DC-WBH5FaceVerifyService');
	// #endif
	const formRef = ref(null); //登录
	const form = reactive({
		userPhone: '',
		smsVerifyCode: '',
		userPassword: '',
		confirmPassword: '',
		nickName: '',
		address: [],
		idNumber: '',
		avatar: '',
		sex: '',
		sexName: '',
		faceAddress: ''
	})
	const state = reactive({
		current: '1',
		password: true,
		cpassword: true,
		loading:false,
		sexShow: false,
		columns: [
			[{
				label: '男',
				id: '1'
			}, {
				label: '女',
				id: '0'
			}]
		]
	})
	const rules = computed(() => {
		return {
			userPhone: [{
					type: 'string',
					required: true,
					message: '请输入手机号',
					trigger: ['blur', 'change'],
				},
				{
					message: '手机号码不正确',
					pattern: matchMobile,
					trigger: ['blur', 'change'],
				},
			],
			smsVerifyCode: [{
				type: 'string',
				required: true,
				min: 6,
				message: '请输入六位验证码',
				trigger: ['blur', 'change'],
			}],
			userPassword: [{
					type: 'string',
					required: true,
					message: '请输入密码',
					trigger: ['blur', 'change'],
				},
				// {
				// 	type: 'string',
				// 	message: '密码长度8位须包含数字、字母、字符组合',
				// 	pattern: matchPassword,
				// 	trigger: ['blur', 'change'],
				// },
			],
			nickName: [{
				type: 'string',
				required: true,
				message: '请输入姓名',
				trigger: ['blur', 'change'],
			}, ],
			sexName: [{
				type: 'string',
				required: true,
				message: '请选择性别',
				trigger: ['blur', 'change'],
			}, ],
			faceAddress: [{
				type: 'string',
				required: true,
				message: '请录入人脸',
				trigger: ['blur', 'change'],
			}, ],
			idNumber: [{
					type: 'any',
					required: true,
					message: '请输入身份证号',
					trigger: ['blur', 'change'],
				},
				{
					message: '身份证号不正确',
					pattern: matchIdNumber,
					trigger: ['blur', 'change'],
				},
			],
			confirmPassword: [{
					type: 'string',
					required: true,
					message: '请输入确认密码',
					trigger: ['blur', 'change'],
				},
				{
					validator: (rule, value) => {
						if (value != form.userPassword)
							return false
						else return true
					},
					message: '两次输入的密码不一致，请重新输入',
				}
			]
		}
	})
	const onNext = async () => {
		const valid = await formRef.value.validate();
		if (valid) {
			if (state.current == '0') {
				const res = await uni.Request.checkSmsVerifyCode({
					smsVerifyCode: form.smsVerifyCode,
					userPhone: form.userPhone
				})
				if (res.retCode != '000') {
					return
				}
			}
			state.current++
		}
	}
	const selectSex = async (e) => {
		form.sexName = e.value[0].label
		form.sex = e.value[0].id
		formRef.value.validateField('sexName')
		state.sexShow = false
		// if(retCode=='000')
		// state.areaColumns = []
	}
	const getAvatar = (e) => {
		form.avatar = e
	}
	onLoad((e) => {
		console.log(11, e);
	})
	const enterH5FaceVerify = async () => {
		const {
			retCode,
			result
		} = await uni.Request.getFaceCheckLink({
			userPhone: form.userPhone,
			nickName: form.nickName,
			idNumber: form.idNumber
		})
		if (retCode == '000') {
			let orderNo = result.match(/orderNo=([^&]+)&/)[1]
			let url = result; //拉起h5刷脸的url
			console.log(url);
			let thirdurl = "http://se.rohest.cn"; //h5刷脸完成后要跳转的接入方的url，这个接入方填写自己的url
			const res = await h5FaceVerifyPlugin.startH5FaceVerify({
				h5faceurl: url,
				h5thirdurl: thirdurl
			}, result => {
				console.log(result, "H5刷脸后跳转到thirdurl所在h5页面的回调");
				h5FaceVerifyPlugin.destroyH5Activity(null); //调用关闭插件的webView.
				uni.Request.queryFacialVerificationResults({
					userPhone: form.userPhone,
					orderNo: orderNo,
					getFile: '2'
				}).then(res => {
					form.faceAddress = res.result
					console.log(res);
				})
				//uniapp todo 接入方自己的逻辑

			}, result => {
				//如果是jsonobject需要转String
				console.log(result, "自定义回调");
				//uniapp todo 接入方自己的逻辑
			});
		}
	}
	const onSubmit = async () => {
		console.log(form);
		const valid = await formRef.value.validate();
		if (valid) {
			state.loading = true
			form.provinceCode = form.address[0].districtCode
			form.cityCode = form.address[1].districtCode
			form.areaCode = form.address[2].districtCode
			const res = await uni.Request.register({
				...form
			})
			if (res.retCode === '000') {
				state.loading = false
				uni.reLaunch({
					url: '/pages/login/index'
				})
				uni.showToast({
					title: '注册成功',
					icon: 'none'
				})
			}
		}
	}
	const tips = ref('');
	const value = ref('');
	const uCodeRef = ref(null);

	const codeChange = (text) => {
		tips.value = text;
	};

	const getCode = async () => {
		await formRef.value.validateField('userPhone', async (res) => {
			if (!res.length)
				if (uCodeRef.value.canGetCode) {
					// 模拟向后端请求验证码
					const res = await uni.Request.sendSmsCheck({
						userPhone: form.userPhone,
						userType: '5',
						smsCheckType: '1'
					})
					// console.log(res);
					if (res.retCode == '000') {
						const res = await uni.Request.getSmsVerifyCode({
							userPhone: form.userPhone,
						})
						if (res.retCode == '000') {
							uni.$u.toast('验证码已发送');
							// 通知验证码组件内部开始倒计时
							uCodeRef.value.start();
						}
					}
				} else {
					uni.$u.toast('倒计时结束后再发送');
				}
		})

	};
</script>

<style lang="scss">
	:deep(.u-form-item__body__right__content__slot) {
		justify-content: end;
	}
</style>