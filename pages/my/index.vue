<template>
  <view class="flex flex-col items-center">
    <view class="absolute h-[200px] w-full bg-[#00aaff] rounded-b-[24px]">
    </view>
    <UploadAvatar :url="info.avatar" class="my-[20px]" @upload="uploadImg" />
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
        :value="(info.sex && (info.sex ? '男' : '女')) || '--'"
        :border="false"
      ></up-cell>
      <up-cell
        size="large"
        title="身份证号"
        :value="info.idNumber"
        :border="false"
        v-if="cellAuth('5')"
      ></up-cell>
      <up-cell
        size="large"
        title="单位"
        :value="info.unitName"
        :border="false"
        v-if="cellAuth('3')"
      ></up-cell>
      <up-cell
        size="large"
        title="职务"
        :value="info.job ? '检察官' : '民警'"
        :border="false"
        v-if="cellAuth('3')"
      ></up-cell>
      <up-cell
        size="large"
        title="手机号"
        :value="info.userPhone"
        :border="false"
        isLink
        @click="changePhone"
      ></up-cell>
      <up-cell
        size="large"
        title="居住地点"
        :value="info.address"
        :border="false"
        v-if="cellAuth('5')"
      ></up-cell>
      <up-cell
        size="large"
        title="人脸采集"
        :border="false"
        v-if="cellAuth('5')"
      >
        <template #value>
          <view class="text-[#00aaff]">
            {{ info.faceStatus ? "已录入" : "未录入" }}
          </view>
        </template>
      </up-cell>
      <up-cell
        size="large"
        title="决定机关"
        :value="info.unitName"
        :border="false"
        v-if="cellAuth('5')"
      ></up-cell>
      <up-cell
        size="large"
        title="监管人"
        :value="info.policeUserName || info.procuratorUserName"
        :border="false"
        v-if="cellAuth('5')"
      ></up-cell>
      <up-cell
        size="large"
        title="取保候审周期"
        :value="info.awaitTrialStartTime + '-' + info.awaitTrialEndTime"
        :border="false"
        v-if="cellAuth('5')"
      ></up-cell>
      <up-cell
        size="large"
        title="活动/禁止区域"
        value=""
        :border="false"
        isLink
        v-if="cellAuth('5')"
      ></up-cell>
    </up-cell-group>
    <view class="w-[300px] mt-[40px]">
      <up-button shape="circle" color="#333" @click="show = true"
        >退出登录</up-button
      >
    </view>
    <up-modal
      :show="show"
      title="是否退出登录"
      @cancel="show = false"
      :showCancelButton="true"
      content=""
      @confirm="logout"
    ></up-modal>
    <Tabbar :type="userStore.userInfo.type"></Tabbar>
  </view>
</template>

<script setup>
import { reactive, ref, computed } from "vue";
import { useUserStore } from "@/stores/modules/user";
import { useGlobalStore } from "@/stores/modules/global";
import Tabbar from "@/components/Tabbar";
import UploadAvatar from "@/components/UploadAvatar";
import { onLoad } from "@dcloudio/uni-app";
const globalStore = useGlobalStore();
const userStore = useUserStore();
const info = ref({});
const show = ref(false);
const changePhone = () => {
  uni.navigateTo({
    url: "/pages/my/changePhone",
  });
};
const cellAuth = (type) => {
  return type == userStore.userInfo.type;
};
const uploadImg = async (url) => {
  const { retCode, retMessage } = await uni.Request.updateUser({
    avatar: url,
  });
  if (retCode == "000") {
    uni.showToast({
      icon: "none",
      title: retMessage,
    });
  }
};
const logout = async () => {
  let ok = await userStore.Logout();
  if (ok) {
    show.value = false;
    globalStore.setGlobalState("selectTab", "0");
  }
};
onLoad(async () => {
  const { retCode, result } = await uni.Request.getUserDetail();
  if (retCode == "000") {
    info.value = result;
	
  }
  console.log(result);
});
</script>

<style lang="scss">
:deep(.u-cell-group__wrapper) {
  background-color: #fff;
  border-radius: 10px;
  width: 90vw;
  border: 1px solid #eee;
}
</style>
