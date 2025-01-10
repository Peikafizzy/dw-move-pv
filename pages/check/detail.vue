<template>
	<view class="p-[16px] bg-white relative">
		<u-icon :name="state.statusImgObj['0']" class="absolute right-[20px] top-[20px]" size="60"></u-icon>
		<Description label="抽查对象" :value="detailInfo.nickName" />
		<Description label="抽查时间" :value="detailInfo.spotCheckStartTime" />
		<template v-if="detailInfo.spotCheckResult!=2||userStore.userInfo.type=='3'">
			<Description label="回复时间" :value="detailInfo.answerTime||'--'" />
			<Description label="位置地点">
				<template #value>
					<view class="flex justify-between">
						<view class="">
							{{detailInfo.address||'--'}}
						</view>
						<view class="text-[#0055ff] font-normal" v-if="detailInfo.positionX">
							<u-icon name="../../static/icon/guide.png" size="24" @click="state.toMap" ></u-icon>
						</view>
					</view>
				</template>
			</Description>
		</template>
		<Description label="抽查人" :value="`${detailInfo.spotCheckName} (${detailInfo.job ?'检察官':'民警'})`" />
		<template v-if="[0,1].includes(detailInfo.spotCheckResult)">
			<Description label="评价时间" :value="detailInfo.spotCheckEndTime" />
			<Description label="抽查结果" :value="state.spotCheckResultObj[detailInfo.spotCheckResult]" />
			<Description label="加/扣分" :value="state.handleText()" />
			<Description label="结果说明" :value="detailInfo.description" />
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
	const detailInfo = ref({
		fileList: [{
			url: 'https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img',
		}, {
			url: 'https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img',
		}]
	})
	const state = reactive({
		statusImgObj: {
			'0': '../../static/image/processed.png',
			'1': '../../static/image/timeOut.png',
		},
		spotCheckResultObj: {
			0: '异常',
			1: '正常',
			2: '超时'
		},
		handleText() {
			if (detailInfo.value.spotCheckResult == '1')
				return `+${detailInfo.value.score}分`
			else
				return `${detailInfo.value.score}分`
		},
		toMap() {
			uni.navigateTo({
				url: `/pages/map/index?longitude=${detailInfo.value.positionX}&latitude=${detailInfo.value.positionY}`
			})
		}
	})
	onLoad(async (e) => {
		let api = {
			'3': uni.Request.spotCheckRecordDetail,
			'5': uni.Request.checkDetail
		}
		const {
			retCode,
			result
		} = await api[userStore.userInfo.type]({
			spotCheckRecordId: e.id
		})
		if (retCode == '000')
			detailInfo.value = result
	})
</script>

<style>
</style>