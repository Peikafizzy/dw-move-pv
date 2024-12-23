<template>
	<view class="p-[16px] bg-white">
		<u-icon :name="state.statusImgObj[detailInfo.auditStatus]" class="absolute right-[20px] top-[20px]" size="60"></u-icon>
		<Description label="申请人">
			<template #value>
				<view class="flex justify-between">
					<view class="">
						{{detailInfo.applyName}}
					</view>
					<view class="text-[#0055ff] font-normal" @click="state.toArchives"
						v-if="userStore.userInfo.type=='3'">
						查看
					</view>
				</view>
			</template>
		</Description>
		<Description label="申请类型" :value="state.appTypeObj[detailInfo.applyType]" />
		<Description label="开始时间" :value="detailInfo.leaveStartTime" />
		<Description label="结束时间" :value="detailInfo.leaveEndTime" />
		<Description label="目的地">
			<template #value>
				<view class="flex justify-between">
					<view class="">
						{{detailInfo.address}}
					</view>
					<view class="text-[#0055ff] font-normal">
						<u-icon name="../../static/icon/guide.png" size="24" @click="state.toMap"></u-icon>
					</view>
				</view>
			</template>
		</Description>
		<Description label="请假事由" :value="detailInfo.leaveReason" />
		<Description label="审批人" :value="detailInfo.auditName" />
		<template v-if="userStore.userInfo.type=='5'">
			<Description label="审批时间" :value="detailInfo.auditTime" />
			<Description label="审批结果" :value="detailInfo.auditResult==1?'同意':'拒绝'" />
			<Description label="审批意见" :value="detailInfo.auditOpinion" />
		</template>
		<template v-if="userStore.userInfo.type=='3'">
			<Description label="审批意见" bold>
				<template #value>
					<view class="font-normal">
						<up-textarea v-model="state.opinion" placeholder="请输入审批意见" count maxlength="200"></up-textarea>
					</view>
				</template>
			</Description>
			<view class="flex justify-between mt-[40px] gap-10">
				<up-button text="拒绝" shape="circle"></up-button>
				<up-button type="primary" text="同意" shape="circle" @click="state.onSubmit"></up-button>
			</view>
		</template>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import {
		useUserStore
	} from '@/stores/modules/user'
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import Description from '@/components/Description';
	const userStore = useUserStore()
	const state = reactive({
		opinion: '',
		appTypeObj: {
			0: '离开限制区域'
		},
		statusImgObj:{
			'0':'../../static/image/pending.png',
			'1':'../../static/image/agreed.png',
			'2':'../../static/image/refused.png',
		},
		toArchives() {
			uni.navigateTo({
				url: '/pages/control/archives'
			})
		},
		toMap() {
			uni.navigateTo({
				url: '/pages/map/index'
			})
		}
	})
	const detailInfo = ref({})
	onLoad(async (e) => {
		const {
			retCode,
			result
		} = await uni.Request.leaveDetail({
			leaveAuditRecordId: e.id
		})
		if (retCode == '000')
			detailInfo.value = result
	})
</script>

<style>
</style>