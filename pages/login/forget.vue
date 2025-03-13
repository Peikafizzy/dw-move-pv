<template>
	<view class="py-[20px] px-[40px]">
		<view class="mb-[20px]">
			<up-steps :current="state.current">
				<up-steps-item title="手机验证"></up-steps-item>
				<up-steps-item title="设置密码"></up-steps-item>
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
				<up-input v-model="form.confirmPassword" border="bottom" :password="state.cpassword"
					placeholder="请输入确认密码" maxlength="6">
					<template #suffix v-if="form.confirmPassword">
						<u-icon v-if="!state.cpassword" name="eye" size="20"
							@click="state.cpassword=!state.cpassword" />
						<u-icon v-if="state.cpassword" name="eye-off" size="20"
							@click="state.cpassword=!state.cpassword" />
					</template>
				</up-input>
			</up-form-item>
		</up-form>
		<view class="my-[60px] flex justify-center">
			<view class="w-[250px]">
				<up-button type="primary" @click="onSubmit" shape="circle" v-if="state.current=='1'">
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
		matchPassword
	} from '@/utils/regExp.js'
	import {
		reactive,
		ref,
		computed
	} from 'vue';
	import {
		useUserStore
	} from '@/stores/modules/user'
	const userStore = useUserStore()
	const formRef = ref(null); //登录
	const form = reactive({
		userPhone: '',
		smsVerifyCode: '',
		userPassword: '',
		confirmPassword: '',
	})
	const state = reactive({
		current: '0',
		password: true,
		cpassword: true,
	})
	const rules = computed(() => {
		return {
			userPhone: [{
					type: 'string',
					required: true,
					message: '请输入用户名/手机号',
					trigger: ['blur', 'change'],
				},
				{
					message: '手机号码不正确',
					pattern: matchMobile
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
				// 	message: '密码不正确',
				// 	pattern: matchPassword
				// },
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
			const res = await uni.Request.checkSmsVerifyCode({
				smsVerifyCode: form.smsVerifyCode,
				userPhone: form.userPhone
			})
			if (res.retCode != '000') {
				return
			}
			state.current++
		}
	}
	const onSubmit = async () => {
		const valid = await formRef.value.validate();
		if (valid) {
			const {
				retCode,
				result
			} = await uni.Request.forgotPassword({
				...form,
				userType: userStore.userInfo.type,
			})
			if (retCode == '000') {
				uni.reLaunch({
					url: '/pages/login/index'
				})
				uni.showToast({
					title: '设置密码成功',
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
						userType: userStore.userInfo.type,
						smsCheckType: '0'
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

<style>
</style>