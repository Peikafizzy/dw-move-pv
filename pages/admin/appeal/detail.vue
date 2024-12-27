<template>
	<view class="p-[16px] bg-white relative">
		<u-icon :name="state.statusImgObj[detailInfo.auditStatus]" class="absolute right-[20px] top-[20px]" size="60"></u-icon>
		<Description label="申诉人" :value="detailInfo.appealName" />
		<Description label="提交时间" :value="detailInfo.appealTime" />
		<Description label="申诉事件" :value="detailInfo.appealEvent" />
		<Description label="申诉原因" :value="detailInfo.appealReason" />
		<up-upload :fileList="detailInfo.fileList" name="1" :deletable="false" :maxCount="3"
			v-if="detailInfo.fileList?.length">
			<view class="">
			</view>
		</up-upload>
		<Description label="审批人" :value="detailInfo.auditName+(detailInfo.job?' (检察官)':' (民警)')" />
		<Description label="审批时间" :value="detailInfo.auditTime" />
		<template v-if="detailInfo.auditStatus!='0'">
			<Description label="审批结果" :value="detailInfo.auditResult=='1'?'通过':'拒绝'" />
			<Description label="审批意见" :value="detailInfo.auditOpinion" />
		</template>
		<template v-else>
			<Description label="审批意见" bold>
				<template #value>
					<view class="font-normal">
						<up-textarea v-model="state.auditOpinion" placeholder="请输入审批意见" count maxlength="200"></up-textarea>
					</view>
				</template>
			</Description>
			<view class="flex justify-between mt-[40px] gap-10">
				<up-button text="拒绝" shape="circle" @click="onSubmit(2)"></up-button>
				<up-button type="primary" text="同意" shape="circle" @click="onSubmit(1)"></up-button>
			</view>
		</template>
	</view>
</template>

<script setup>
	import Description from '@/components/Description';
	import {
		reactive,
		ref
	} from 'vue';
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import {
		useUserStore
	} from '@/stores/modules/user'
	const userStore = useUserStore()
	const detailInfo = ref({})
	const state = reactive({
		appealRecordId: '',
		auditOpinion:'',
		statusImgObj: {
			0: '../../../static/image/pending.png',
			1: '../../../static/image/agreed.png',
			2: '../../../static/image/refused.png',
		}
	})
	const onSubmit = async(auditResult) =>{
		const {
			retCode,
			retMessage
		} = await uni.Request.handleAppealRecord({
			appealRecordId:state.appealRecordId,
			auditOpinion:state.auditOpinion,
			auditResult:auditResult
		})
		if (retCode == '000') {
			uni.showToast({
				icon:'none',
				title:retMessage
			})
			uni.navigateBack()
		}
	}
	onLoad(async (e) => {
		state.appealRecordId = e.id
		let api = {
			'3': uni.Request.appealRecordDetail,
			'5': uni.Request.callDetail
		}
		const {
			retCode,
			result
		} = await api[userStore.userInfo.type]({
			appealRecordId: e.id
		})
		if (retCode == '000')
			detailInfo.value = result
	})
</script>

<style>
</style>