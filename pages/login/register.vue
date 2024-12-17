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
			<up-form-item label="手机号" prop="phone" borderBottom required v-if="state.current =='0'">
				<up-input v-model="form.phone" border="bottom" type="number" maxlength="11"
					placeholder="请输入手机号"></up-input>
			</up-form-item>
			<up-form-item label="验证码" prop="message" borderBottom required v-if="state.current =='0'">
				<up-input v-model="form.message" border="bottom" type="number" placeholder="请输入验证码" maxlength="6">
					<template #suffix>
						<up-code :seconds="60" ref="uCodeRef" @change="codeChange"></up-code>
						<up-button plain @tap="getCode" :text="tips" type="primary" size="mini"></up-button>
					</template>
				</up-input>
			</up-form-item>
			<up-form-item label="登录密码" prop="password" borderBottom v-if="state.current =='1'">
				<up-input v-model="form.password" border="bottom" :password="state.password"
					placeholder="密码长度8位须包含数字、字母、字符组合" maxlength="8">
					<template #suffix v-if="form.password">
						<u-icon v-if="!state.password" name="eye" size="20" @click="state.password=!state.password" />
						<u-icon v-if="state.password" name="eye-off" size="20"
							@click="state.password=!state.password" />
					</template>
				</up-input>
			</up-form-item>
			<up-form-item label="确认密码" prop="confirmPassword" borderBottom v-if="state.current =='1'">
				<up-input v-model="form.confirmPassword" border="bottom" :password="state.cpassword"
					placeholder="请输入确认密码" maxlength="8">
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
					<UploadAvatar shape="square" class="my-[10px]" />
					<view class="text-[12px]">
						头像图片
					</view>
				</view>
				<up-form-item label="姓名" prop="name" borderBottom required>
					<up-input v-model="form.name" border="bottom" maxlength="20" placeholder="请输入姓名"></up-input>
				</up-form-item>
				<up-form-item label="性别" prop="genderName" borderBottom required @click="state.sexShow=true">
					<up-input v-model="form.genderName" border="bottom"  placeholder="请选择性别" suffixIcon="arrow-right"></up-input>
				</up-form-item>
				<up-form-item label="身份证号" prop="phone" borderBottom required>
					<up-input v-model="form.phone" border="bottom" type="number" maxlength="18"
						placeholder="请输入身份证号"></up-input>
				</up-form-item>
				<up-form-item label="居住地点" prop="genderName" borderBottom required @click="state.sexShow=true">
					<up-input v-model="form.genderName" border="bottom"  placeholder="请选择居住地" suffixIcon="arrow-right"></up-input>
				</up-form-item>
				<up-form-item label="人脸采集" prop="genderName" borderBottom required labelPosition="left">
					<view class="text-[#00aaff] text-right">
						开始录入
					</view>
				</up-form-item>
			</template>
		</up-form>
		<up-picker :show="state.sexShow" :columns="state.columns" keyName="label" @cancel="state.sexShow=false" @confirm="selectGender"></up-picker>
		<view class="my-[60px] flex justify-center">
			<view class="w-[250px]">
				<up-button type="primary" @click="onSubmit" shape="circle" v-if="state.current=='2'">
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
	import UploadAvatar from '@/components/UploadAvatar';
	import {
		reactive,
		ref,
		computed
	} from 'vue';
	const formRef = ref(null); //登录
	const form = reactive({
		phone: '',
		message: '',
		password: '',
		confirmPassword: '',
		name: '',
		gender: '',
		genderName: '',
		cardNo: '',
		face: ''
	})
	const state = reactive({
		current: '0',
		password: true,
		cpassword: true,
		sexShow: false,
		columns: [[{
			label: '男',
			id: '0'
		}, {
			label: '女',
			id: '1'
		}]]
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
			}],
			password: [{
					type: 'string',
					required: true,
					message: '请输入密码',
					trigger: ['blur', 'change'],
				},
				{
					type: 'string',
					message: '密码不正确',
					pattern: matchPassword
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
						if (value != form.password)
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
		console.log(valid);
		if (valid)
			state.current++
	}
	const selectGender =(e)=>{
		state.sexShow =false
		form.gender = e.value[0].id
		form.genderName = e.value[0].label
	}
	const onSubmit = async () => {
		const valid = await formRef.value.validate();
		if (valid){
			uni.reLaunch({
				url:'/pages/login/index'
			})
			uni.showToast({
				title: '注册成功',
				icon: 'none'
			})
			}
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