<template>
	<view class="text-center p-[40px]">
		<view class="">
			<image src="../../static/logo.png" mode="" class="w-[100px] h-[100px] my-[20px]"></image>
			<view class="text-[20px]">
				非羁押监管平台
			</view>
			<view class="">
				{{`非羁押${userStore.userInfo.type=='5'?'':'管理'}人员`}}
			</view>
			<up-form labelPosition="left" :model="form" :rules="rules" ref="loginForm">
				<up-form-item label="" prop="userPhone" borderBottom>
					<up-input v-model="form.userPhone" border="bottom" type="number" prefixIcon="account" maxlength="11"
						placeholder="手机号"></up-input>
				</up-form-item>
				<up-form-item label="" prop="userPassword" borderBottom v-if="!state.message">
					<up-input v-model="form.userPassword" border="bottom" prefixIcon="lock" :password="state.password"
						placeholder="密码" maxlength="8">
						<template #suffix v-if="form.userPassword">
							<u-icon v-if="!state.password" name="eye" size="20"
								@click="state.password=!state.password" />
							<u-icon v-if="state.password" name="eye-off" size="20"
								@click="state.password=!state.password" />
						</template>
					</up-input>
				</up-form-item>
				<up-form-item label="" prop="smsVerifyCode" borderBottom v-if="state.message">
					<up-input v-model="form.smsVerifyCode" border="bottom" type="number" prefixIcon="email"
						placeholder="短信验证码" maxlength="6">
						<template #suffix>
							<up-code :seconds="60" ref="uCodeRef" @change="codeChange"></up-code>
							<up-button plain @tap="getCode" :text="tips" type="primary" size="mini"></up-button>
						</template>
					</up-input>
				</up-form-item>
				<view class="flex justify-between my-[10px]">
					<view class="text-[#00aaff]" @click="state.message=!state.message">
						{{`用${state.message?'密码':'短信验证码'}登录`}}
					</view>
					<view class="text-[#999]" v-if="!state.message" @click="toForget">
						忘记密码
					</view>
				</view>
			</up-form>
			<view class="my-[20px] flex justify-center">
				<view class="w-[250px] mt-[40px]">
					<up-button type="primary" @click="onSubmit" shape="circle">
						登录
					</up-button>
				</view>
			</view>
			<view class="text-[#00aaff] my-[20px] inline-block" @click="toRegister" v-if="userStore.userInfo.type=='5'">
				注册
			</view>
			<view class="text-[#00aaff]" @click="toRole">
				切换登录方式
			</view>
			<!-- </van-form> -->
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
	const loginForm = ref(null); //登录
	const form = reactive({
		userPhone: '',
		smsVerifyCode: '',
		userPassword: '',
	})
	const state = reactive({
		password: true,
		message: false,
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
					pattern: matchMobile
				},
			],
			userPassword: [{
				type: 'string',
				required: true,
				message: '请输入密码',
				trigger: ['blur', 'change'],
			}, ],
			smsVerifyCode: [{
				type: 'string',
				required: true,
				min: 6,
				message: '请输入六位验证码',
				trigger: ['blur', 'change'],
			}, ]
		}
	})
	const toRole = () => {
		uni.reLaunch({
			url: '/pages/login/role'
		})
	}
	const toRegister = () => {
		uni.navigateTo({
			url: '/pages/login/register'
		})
	}
	const toForget = () => {
		uni.navigateTo({
			url: '/pages/login/forget'
		})
	}
	const onSubmit = async () => {
		const valid = await loginForm.value.validate();
		if (valid) {
			const {
				retCode,
				result
			} = await uni.Request.login({
				...form,
				userType: userStore.userInfo.type,
			})
			if (retCode == '000') {
				userStore.setToken(result)
				uni.reLaunch({
					url: '/pages/home/index'
				})
			}
		}
	}
	const toScan = () => {
		uni.scanCode({
			success: function(res) {
				// console.log('条码类型：' + res.scanType);
				address.value = res.result;
			}
		});
	}
	const tips = ref('');
	const value = ref('');
	const uCodeRef = ref(null);

	const codeChange = (text) => {
		tips.value = text;
	};

	const getCode = async () => {
		await loginForm.value.validateField('userPhone', async (res) => {
			if (!res.length)
				if (uCodeRef.value.canGetCode) {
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

<style lang="scss">
	:deep(.u-icon__icon) {
		color: #00aaff !important;
	}

	:deep(.u-form-item__body__right__message) {
		text-align: left;
	}
</style>