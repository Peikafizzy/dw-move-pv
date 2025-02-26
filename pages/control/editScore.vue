<template>
	<view class="p-[16px] bg-white">
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="行为" prop="scoreRuleId" borderBottom required>
				<y-select :columns="state.typeColumns" placeholder="请选择行为" v-model:value="form.scoreRuleId"
					style="width: 100%;" keyId="scoreRuleId" disabledColor="#fff" keyName="behavior"
					@onConfirm="state.selectBehavior" />
			</up-form-item>
			<up-form-item label="加减分" prop="scoreType" borderBottom >
				<up-radio-group v-model="form.scoreType" placement="row">
					<up-radio :customStyle="{marginBottom: '8px'}" label="加分" :name="0">
					</up-radio>
					<up-radio :customStyle="{marginBottom: '8px'}" label="扣分" :name="1">
					</up-radio>
				</up-radio-group>
			</up-form-item>
			<up-form-item label="分值" prop="score" borderBottom >
				<up-input v-model="form.score" placeholder="请输入分值" border="bottom" type="number"></up-input>
			</up-form-item>
			<up-form-item label="备注" prop="remark" borderBottom >
				<up-textarea v-model="form.remark" placeholder="请输入备注" count maxlength="200"></up-textarea>
			</up-form-item>
		</up-form>
		<view class="mt-[60px] w-full">
			<up-button type="primary" text="确定" shape="square" @click="onSubmit"></up-button>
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
	import ySelect from '@/components/y-select.vue';
	const formRef = ref('')
	const state = reactive({
		show: false,
		typeColumns: [],
		userList: [],
		selectBehavior(item) {
			form.scoreType = item[0].scoreType
			form.score = item[0].score
			form.behavior = item[0].behavior
		},
	})
	const form = reactive({
		accountId:'',
		behavior: '',
		scoreRuleId: '',
		scoreType: '',
		score: '',
		remark: '',
		callContent: '',
	})
	const rules = ref({
		scoreRuleId: [{
			type: 'string',
			required: true,
			message: '请选择行为',
			trigger: ['blur', 'change'],
		}],
	})
	const onSubmit = async () => {
		const valid = await formRef.value.validate();
		if (valid) {
			const {
				retCode,
				retMessage
			} = await uni.Request.updateScore(form)
			if (retCode == '000') {
				uni.showToast({
					icon: 'none',
					title: retMessage
				})
				uni.navigateBack()
			}
		}
	}
	onLoad(async (e) => {
		form.accountId =e.id
		const {
			retCode,
			result
		} = await uni.Request.scoreRuleList()
		if (retCode == '000') {
			state.typeColumns = [result]
			console.log(state.typeColumns);
		}
	})
</script>

<style lang="scss" scoped>
</style>