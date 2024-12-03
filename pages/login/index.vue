<template>
	<view class="text-center p-[40px]">
		<view class="">
			<image src="../../static/logo.png" mode="" class="w-[100px] h-[100px] my-[20px]"></image>
			<view class="text-[20px]">
				非羁押数字监管平台
			</view>
			<view class="">
				{{`非羁押${state.type=='1'?'':'管理'}人员`}}
			</view>
			<up-form labelPosition="left" :model="form" :rules="rules" ref="loginForm">
				<up-form-item label="" prop="phone" borderBottom>
					<up-input v-model="form.phone" border="bottom" type="number" prefixIcon="account" maxlength="11"
						placeholder="手机号"></up-input>
				</up-form-item>
				<up-form-item label="" prop="password" borderBottom v-if="!state.message">
					<up-input v-model="form.password" border="bottom" prefixIcon="lock" :password="state.password"
						placeholder="密码" maxlength="8">
						<template #suffix v-if="form.password">
							<u-icon v-if="!state.password" name="eye" size="20"
								@click="state.password=!state.password" />
							<u-icon v-if="state.password" name="eye-off" size="20"
								@click="state.password=!state.password" />
						</template>
					</up-input>
				</up-form-item>
				<up-form-item label="" prop="message" borderBottom v-if="state.message">
					<up-input v-model="form.message" border="bottom" type="number" prefixIcon="email"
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
				<view class="w-[250px]">
					<up-button type="primary" @click="onSubmit" shape="circle">
						登录
					</up-button>
				</view>
			</view>
			<view class="text-[#00aaff] my-[20px]" @click="toRegister" v-if="state.type=='1'">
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
	import { useUserStore } from '@/stores/modules/user'
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import {
		reactive,
		ref,
		computed
	} from 'vue';
	const userStore = useUserStore()
	const loginForm = ref(null); //登录
	const form = reactive({
		phone: '',
		message: '',
		password: '',
	})
	const state = reactive({
		password: true,
		message: false,
		type: 0,
	})

	const rules = computed(() => {
		return {
			phone: [{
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
			password: [{
				type: 'string',
				required: true,
				message: '请输入密码',
				trigger: ['blur', 'change'],
			}, ],
			message: [{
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
		if (valid)
			userStore.userInfo.type = state.type
			uni.switchTab({
				url: '/pages/home/index' 
			})
	}
	const toScan = () => {
		uni.scanCode({
			success: function(res) {
				// console.log('条码类型：' + res.scanType);
				address.value = res.result;
			}
		});
	}
	onLoad((e) => {
		console.log(e.type);
		state.type = e.type
	})
	const tips = ref('');
	const value = ref('');
	const uCodeRef = ref(null);

	const codeChange = (text) => {
		tips.value = text;
	};

	const getCode = () => {
		if (uCodeRef.value.canGetCode) {
			// 模拟向后端请求验证码
			uni.showLoading({
				title: '正在获取验证码',
			});
			setTimeout(() => {
				uni.hideLoading();
				// 这里此提示会被start()方法中的提示覆盖
				uni.$u.toast('验证码已发送');
				// 通知验证码组件内部开始倒计时
				uCodeRef.value.start();
			}, 1500);
		} else {
			uni.$u.toast('倒计时结束后再发送');
		}
	};
</script>

<style lang="less">
	:deep(.u-icon__icon) {
		color: #00aaff !important;
	}

	:deep(.u-form-item__body__right__message) {
		text-align: left;
	}
</style>