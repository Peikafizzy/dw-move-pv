<template>
	<view class="p-[16px] bg-white relative">
		<u-icon :name="state.statusImgObj['0']" class="absolute right-[20px] top-[20px]" size="60"></u-icon>
		<Description label="申诉人" value="李四" />
		<Description label="提交时间" value="2024/11/11 11/11" />
		<Description label="申诉事件" value="申诉事件" />
		<Description label="申诉原因" value="这是申诉原因这是申诉原因这是申诉原因这是申诉原因" />
		<up-upload :fileList="detailInfo.fileList" name="1" :deletable="false" :maxCount="3" v-if="detailInfo.fileList.length">
			<view class="">
			</view>
		</up-upload>
		<Description label="审批人" value="余飞 (民警)" />
		<Description label="审批时间" value="2024/11/11 11/11" />
		<Description label="审批结果" value="同意" />
		<Description label="审批意见" value="这个是审批意见审批意见审批意见审批意见审批意见" />
		<Description label="审批意见" bold>
			<template #value>
				<view class="font-normal">
					<up-textarea v-model="explanation" placeholder="请输入审批意见" count maxlength="200"></up-textarea>
				</view>
			</template>
		</Description>
		<view class="flex justify-between mt-[40px] gap-10">
			<up-button text="拒绝" shape="circle"></up-button>
			<up-button type="primary" text="同意" shape="circle" @click="onSubmit"></up-button>
		</view>
	</view>
</template>

<script setup>
	import Description from '@/components/Description';
	import {
		reactive,
		ref
	} from 'vue';
	const detailInfo = ref({
		fileList: [{
			url: 'https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img',
		}, {
			url: 'https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img',
		}]
	})
	const state = reactive({
		statusImgObj:{
			'0':'../../../static/image/pending.png',
			'1':'../../../static/image/agreed.png',
			'2':'../../../static/image/refused.png',
		}
	})
</script>

<style>
</style>