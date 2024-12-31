<template>
	<view class="px-[20px] mt-[40px]">
		<up-form labelPosition="left" :model="form" :rules="rules" ref="formRef">
			<up-form-item label="" prop="userPhone" borderBottom>
				<up-input v-model="form.userPhone" type="number" border="bottom" prefixIcon="account" maxlength="11"
					placeholder="变更后的手机号"></up-input>
			</up-form-item>
			<up-form-item label="" prop="smsVerifyCode" borderBottom>
				<up-input v-model="form.smsVerifyCode" border="bottom" prefixIcon="email" placeholder="短信验证码"
					maxlength="6">
					<template #suffix>
						<up-code :seconds="60" ref="uCodeRef" @change="codeChange"></up-code>
						<up-button plain @tap="getCode" :text="tips" type="primary" size="small"></up-button>
					</template>
				</up-input>
			</up-form-item>
		</up-form>
		<view class="my-[60px] flex justify-center">
			<view class="w-[250px]">
				<up-button type="primary" @click="onSubmit" shape="circle">
					提交
				</up-button>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		matchMobile,
	} from '@/utils/regExp.js'
	import {
		reactive,
		ref,
		computed
	} from 'vue';
	import {
		useUserStore
	} from '@/stores/modules/user'
	import {
		useGlobalStore
	} from '@/stores/modules/global'
	const globalStore = useGlobalStore()
	const userStore = useUserStore()
	const formRef = ref(null); //登录
	const form = reactive({
		userPhone: '',
		smsVerifyCode: '',
	})
	const rules = computed(() => {
		return {
			userPhone: [{
					type: 'string',
					required: true,
					message: '请输入变更后的手机号',
					trigger: ['blur', 'change'],
				},
				{
					message: '手机号码不正确',
					pattern: matchMobile
				},
				{
					validator: (rule, value) => {
						if (value == userStore.userInfo.userPhone)
							return false
						else return true
					},
					message: '与原手机号一致，请重新输入',
				}
			],
			smsVerifyCode: [{
				type: 'string',
				required: true,
				min: 6,
				message: '请输入六位验证码',
				trigger: ['blur', 'change'],
			}, ]
		}
	})
	const onSubmit = async () => {
		const valid = await formRef.value.validate();
		if (valid) {
			const {
				retCode,
				retMessage
			} = await uni.Request.updateUserPhone(form)
			if (retCode == '000') {
				let res = await userStore.Logout()
				if (res)
					globalStore.setGlobalState('selectTab', '0')
				// uni.showToast({
				// 	title: '修改成功',
				// 	icon: 'none'
				// })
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