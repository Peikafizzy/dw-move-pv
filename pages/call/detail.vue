<template>
	<view class="p-[16px] bg-white">
		<Description label="取保候审人" value="李四" />
		<Description label="传唤时间" value="2024/11/11 11:11" />
		<Description label="传唤地点">
			<template #value>
				<view class="flex justify-between">
					<view class="">
						厦门市集美区
					</view>
					<view class="text-[#0055ff] font-normal">
						<u-icon name="../../static/icon/guide.png" size="24" @click="toMap"></u-icon>
					</view>
				</view>
			</template>
		</Description>
		<Description label="传唤内容" value="发动军事反击离开家打算离开减肥疗法福克斯的龙卷风2士大夫艰苦" />
		<!-- <up-upload :fileList="detailInfo.fileList" name="1" :deletable="false" :maxCount="3">
			<view class="">
			</view>
		</up-upload> -->
		<Upload :disabled="true" />
		<u-line></u-line>
		<view class="">
			<view class="text-[18px] font-bold my-[20px]">
				流程
			</view>
			<view class="flex  w-full gap-16">
				<view class="w-[60px] h-[60px] rounded-[6px] relative">
					<image src="../../static/logo.png" mode="" class="w-[60px] h-[60px] rounded-[6px]">
					</image>
					<u-icon name="checkmark-circle-fill" color="#55aaff" size="20"
						class="absolute right-[-4px] z-10 top-[-4px]"></u-icon>
				</view>
				<view class="flex-1 flex flex-col justify-between gap-20 text-[13px] text-[#999]">
					<view class="">
						<text class="text-[16px] font-bold text-[#333]">张三</text> (检察官)
					</view>
					<view class="">
						2024/11/14 11:11
					</view>
				</view>
				<view class="text-[#00aaff] text-right mt-[16px]">
					发起申请
				</view>
			</view>
			<view class="h-[30px] w-[60px] px-[16px] py-[10px]">
				<up-line direction="col" color="#999"></up-line>
			</view>
			<view class="flex  w-full gap-16">
				<view class="w-[60px] h-[60px] rounded-[6px] relative">
					<image src="../../static/logo.png" mode="" class="w-[60px] h-[60px] rounded-[6px]">
					</image>
					<u-icon name="checkmark-circle-fill" color="#55aaff" size="20"
						class="absolute right-[-4px] z-10 top-[-4px]"></u-icon>
				</view>
				<view class="flex-1 flex flex-col justify-between gap-20 text-[13px] text-[#999]">
					<view class="">
						<text class="text-[16px] font-bold text-[#333]">张三</text> (检察官)
					</view>
					<view class="">
						2024/11/14 11:11
					</view>
					<view class="bg-[#eee] rounded-[6px] py-[2px] px-[4px]">
						这是的首发式地方士大夫但是立刻解放安抚·发达范德萨发
					</view>
				</view>
				<view class="text-[#00aaff] text-right mt-[16px]">
					已接受
				</view>
			</view>
		</view>
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="申诉原因" prop="address" borderBottom required>
				<up-textarea v-model="form.address" placeholder="请输入申诉原因" count maxlength="200"></up-textarea>
			</up-form-item>
		</up-form>
		<view class="flex justify-between mt-[40px] gap-10">
			<up-button text="拒绝" shape="circle"></up-button>
			<up-button type="primary" text="同意" shape="circle" @click="onSubmit"></up-button>
		</view>
	</view>
</template>

<script setup>
	import {
		ref,
		reactive
	} from 'vue';
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import Upload from '@/components/Upload';
	import Description from '@/components/Description';
	const form = reactive({
		address: '',
	})
	const rules = ref({
		phone: [{
			type: 'string',
			required: true,
			message: '请输入用户名/手机号',
			trigger: ['blur', 'change'],
		}, ],
	})
	const detailInfo = ref({
		fileList: [{
			url: 'https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img',
		}, {
			url: 'https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img',
		}]
	})
	const toMap = () => {
		uni.navigateTo({
			url: '/pages/map/index'
		})
	}
	const onSubmit = () => {}
	onLoad(async (e) => {
		const {
			retCode,
			result
		} = await uni.Request.callDetail({
			leaveAuditRecordId: e.id
		})
		if (retCode == '000')
			detailInfo.value = result
	})
</script>

<style>
</style>