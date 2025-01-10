<template>
	<view class="p-[16px] bg-white">
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="完成情况描述" prop="remark" borderBottom required>
				<up-textarea v-model="form.remark" placeholder="请输入完成情况描述" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="附件" prop="pList" borderBottom v-if="false">
				<Upload :type="0" :pathType="2" />
			</up-form-item>
			<up-form-item label="图片(仅支持jpg,jpeg,png)" prop="picList" borderBottom required>
				<Upload v-model:value="form.picList" :max="6" :pathType="3" />
			</up-form-item>
			<up-form-item label="位置地点" prop="address" borderBottom>
				<view class="flex-1" @click="toMap">
					<up-input v-model="form.address" border="bottom" readonly placeholder="请选择位置地点" suffixIcon="map-fill"
						style="pointer-events: none;"></up-input>
				</view>
			</up-form-item>
		</up-form>
		<view class="mt-[60px] w-full">
			<up-button type="primary" text="发送" shape="square" @click="onSubmit"></up-button>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import {
		onLoad,
		onShow
	} from '@dcloudio/uni-app'
	import eventBus from '@/utils/eventBus'
	import Upload from '@/components/Upload';
	const formRef = ref('')
	const form = reactive({
		taskId: '',
		remark: '',
		address: '',
		positionX: '',
		positionY: '',
		picList: [],
		pList: [],
		fileList: []
	})
	const rules = ref({
		remark: [{
			type: 'string',
			required: true,
			message: '请输入完成情况描述',
			trigger: ['blur', 'change'],
		}, ],
		picList: [{
			type: 'array',
			required: true,
			message: '请选择图片',
			trigger: ['blur', 'change'],
		}, ],
	})
	const toMap = () => {
		uni.navigateTo({
			url: '/pages/map/search'
		})
	}
	const onSubmit = async () => {
		console.log(form);
		const vaild = await formRef.value.validate()
		if (vaild) {
			form.picList.forEach(item => {
				form.fileList.push({
					fileType: 1,
					filePath: item
				})
			})
			const {
				retCode,
				retMessage
			} = await uni.Request.completeTask(form)
			if (retCode == '000') {
				uni.showToast({
					icon:'none',
					title:retMessage
				})
				uni.navigateBack()
			}
		}
	}
	onLoad((e) => {
		form.taskId = e.id
	})
	onShow(() => {
		eventBus.on('selectArea', (res) => {
			form.address = res.province + res.city + res.district + res.name
			let lon = res.location.split(',')
			form.positionX = lon[0]
			form.positionY = lon[1]
		});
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