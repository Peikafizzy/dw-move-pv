<template>
  <view class="flex pb-[50px] flex-col items-center">
    <view class="absolute h-[200px] w-full bg-[#00aaff] rounded-b-[24px]">
    </view>
    <view class="my-[30px]">
      <up-avatar
        :src="uni.BASE_FILE_URL + info.avatar"
        :size="60"
        shape="circle"
      ></up-avatar>
    </view>
    <up-cell-group :border="false">
      <view class="text-[18px] font-bold pt-[20px] px-[10px]"> 基本信息 </view>
      <up-cell
        size="large"
        title="姓名"
        :value="info.nickName"
        :border="false"
      ></up-cell>
      <up-cell
        size="large"
        title="性别"
        :value="info.sex ? '男' : '女'"
        :border="false"
      ></up-cell>
      <up-cell
        size="large"
        title="身份证号"
        :value="info.idNumber"
        :border="false"
      ></up-cell>
      <up-cell
        size="large"
        title="手机号"
        :value="info.userPhone"
        :border="false"
      ></up-cell>
    </up-cell-group>
    <up-cell-group :border="false">
      <view class="text-[18px] font-bold pt-[20px] px-[10px]">
        保证人信息
      </view>
      <up-cell
        size="large"
        title="保证人"
        :value="info.guaranteeName || '--'"
        :border="false"
      ></up-cell>
      <up-cell
        size="large"
        title="保证人联系方式"
        :value="info.guaranteePhone || '--'"
        :border="false"
      ></up-cell>
    </up-cell-group>
    <up-cell-group :border="false">
      <view class="text-[18px] font-bold pt-[20px] px-[10px]">
        取保候审信息
      </view>
      <up-cell
        size="large"
        title="决定机关"
        :value="info.unitName"
        :border="false"
      ></up-cell>
      <up-cell size="large" title="监管人" :border="false">
        <template #value>
          {{ supervisor }}
        </template>
      </up-cell>
      <up-cell
        size="large"
        title="取保候审周期"
        :value="info.awaitTrialStartTime + '-' + info.awaitTrialEndTime"
        :border="false"
      ></up-cell>
      <up-cell size="large" title="活动/禁止区域" :border="false" v-if="false">
        <template #value>
          <view class="" @click.stop="toTrace()">
            <up-icon name="../../static/icon/local.png" size="24"></up-icon>
          </view>
        </template>
      </up-cell>
      <up-cell size="large" title="非羁押码" :border="false">
        <template #value>
          <view class="" @click.stop="toCode()">
            <up-icon name="../../static/icon/qrcode.png" size="24"></up-icon>
          </view>
        </template>
      </up-cell>
    </up-cell-group>
	<view class="fixed bottom-0 w-full">
		<view class="px-[20px]">
			<up-button type="primary" text="编辑" shape="square" @click="toEdit"></up-button>
		</view>
	</view>
  </view>
</template>
<script setup>
import { computed, reactive, ref } from "vue";
import { onLoad,onShow } from "@dcloudio/uni-app";
const info = ref({});
const toTrace = () => {
  uni.navigateTo({
    url: "/pages/user/trace/index?id=" + info.value.accountId,
  });
};
const toCode = () => {
  uni.navigateTo({
    url: "/pages/control/qrcode?id=" + info.value.accountId,
  });
};
const toEdit = () =>{
	uni.navigateTo({
	  url: "/pages/control/editArchives?id=" + info.value.accountId,
	});
}
const supervisor = computed(() => {
  const police = info.value.policeUserName
    ? `${info.value.policeUserName}(民警)`
    : "";
  const procurator = info.value.procuratorUserName
    ? `${info.value.procuratorUserName}(检察官)`
    : "";
  return [police, procurator].filter(Boolean).join("、");
});
onShow(async()=>{
	if(info.value.accountId){
	const { retCode, result } = await uni.Request.getNonCustodialAccountInfo({
	  accountId: info.value.accountId,
	});
	if (retCode == "000") {
	  info.value = result;
	}
	}
})
onLoad(async (e) => {
	
  const { retCode, result } = await uni.Request.getNonCustodialAccountInfo({
    accountId: e.id,
  });
  if (retCode == "000") {
    info.value = result;
  }
});
</script>

<style lang="scss">
:deep(.u-cell-group__wrapper) {
  background-color: #fff;
  border-radius: 10px;
  width: 90vw;
  margin-bottom: 10px;
  border: 1px solid #eee;
}
</style>
