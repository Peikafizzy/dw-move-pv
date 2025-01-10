<template>
	<view class="p-[16px] bg-white relative">
		<view class="pb-[50px]">
			<Description label="标题" :value="detailInfo.title" />
			<Description label="任务详情" :value="detailInfo.taskDetail" />
			<Description label="接收人" :value="detailInfo.receiveName" />
			<Description label="截止时间" :value="detailInfo.deadline" />
			<Description label="激励分值" :value="detailInfo.score" />
			<u-line></u-line>
			<view class="text-[18px] font-bold my-[20px]"> 完成情况 </view>
			<up-collapse :border="false">
				<up-collapse-item :border="false" v-for="item in detailInfo.taskCompletionRespList" :key="item">
					<template #icon>
						<!-- <image src="../../../static/logo.png" mode="" class="w-[50px] h-[50px] rounded-[6px]" /> -->
						<up-avatar :src="uni.BASE_FILE_URL + item.avatar" :size="50" shape="square"></up-avatar>
					</template>
					<template #title>
						<view class="flex flex-col justify-between gap-20 text-[13px] text-[#999]">
							<view class="">
								<text class="text-[16px] font-bold text-[#333]">{{
                  item.completeName
                }}</text>
								({{ item.accusationTypeStr }})
							</view>
							<view class="">
								{{ item.completeTime }}
							</view>
						</view>
					</template>
					<template #value>
						<text class="text-[13px] text-[#999]">折叠</text>
					</template>
					<view class="mt-[10px]" v-for="subItem in item.taskCompletionRespList" :key="subItem"
						v-if="userStore.userInfo.type=='3'">
						<view class="">
							{{ subItem.remark }}
						</view>
						<!-- <view class="my-[10px]"> pdf </view> -->
						<view class="my-[10px]">
							<Upload :disabled="true"
								:value="subItem.taskCompletionFileRespList?.map(item=>{if(item.fileType==1)return item.filePath})" />
						</view>
						<view class="my-[10px] text-[13px] text-[#999]">
							{{subItem.completeTime}}
						</view>
						<view class="text-[13px] text-[#999] flex gap-10" v-if="subItem.address">
							<up-icon name="map-fill"></up-icon>
							<text>{{ subItem.address }}</text>
						</view>
					</view>
					<view class="" v-if="userStore.userInfo.type=='5'">
						<view class="">
							{{ item.remark }}
						</view>
						<!-- <view class="my-[10px]"> pdf </view> -->
						<view class="my-[10px]">
							<Upload :disabled="true"
								:value="item.taskCompletionFileRespList.map(item=>{if(item.fileType==1)return item.filePath})" />
						</view>
						<view class="text-[13px] text-[#999] flex gap-10" v-if="item.address">
							<up-icon name="map-fill"></up-icon>
							<text>{{ item.address }}</text>
						</view>
					</view>
				</up-collapse-item>
			</up-collapse>
		</view>
		<view class="fixed bottom-0 w-[90%]" v-if="userStore.userInfo.type == '5'&&detailInfo.taskCompleteResult=='0'">
			<up-button type="primary" text="填写完成情况" shape="square" @click="toFinish"></up-button>
		</view>
	</view>
</template>

<script setup>
	import Description from "@/components/Description";
	import {
		reactive,
		ref
	} from "vue";
	import {
		onLoad,
		onShow
	} from "@dcloudio/uni-app";
	import {
		useUserStore
	} from "@/stores/modules/user";
	import Upload from "@/components/Upload";
	const userStore = useUserStore();
	const detailInfo = ref({
		fileList: [{
				url: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img",
			},
			{
				url: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img",
			},
		],
	});
	const taskId = ref("");
	const toFinish = () => {
		uni.navigateTo({
			url: "/pages/user/activity/finish?id=" + taskId.value,
		});
	};
	onLoad((e) => {
		taskId.value = e.id;
	});
	onShow(async () => {
		let api = {
			3: uni.Request.chargeTaskDetail,
			5: uni.Request.taskDetail,
		};
		const {
			retCode,
			result
		} = await api[userStore.userInfo.type]({
			taskId: taskId.value,
		});
		if (retCode == "000") detailInfo.value = result;
	});
</script>

<style></style>