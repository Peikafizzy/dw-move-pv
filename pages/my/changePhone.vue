<template>
	<view class="p-[20px]">
		<up-form labelPosition="left" :model="form" :rules="rules" ref="formRef">
			<up-form-item label="" prop="phone" borderBottom>
				<up-input v-model="form.phone" type="number" border="bottom" prefixIcon="account" maxlength="11"
					placeholder="手机号"></up-input>
			</up-form-item>
			<up-form-item label="" prop="message" borderBottom>
				<up-input v-model="form.message" border="bottom" prefixIcon="email" placeholder="短信验证码" maxlength="6">
					<template #suffix>
						<up-code :seconds="60" ref="uCodeRef" @change="codeChange"></up-code>
						<up-button plain @tap="getCode" :text="tips" type="primary" size="mini"></up-button>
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
	const formRef = ref(null); //登录
	const form = reactive({
		phone: '',
		message: '',
	})
	const rules = computed(() => {
		return {
			phone: [{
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
			message: [{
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
		if (valid)
			uni.showToast({
				title: '修改成功',
				icon: 'none'
			})
	}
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

<style>
</style>