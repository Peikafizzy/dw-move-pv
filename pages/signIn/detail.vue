<template>
  <view class="p-[16px] bg-white relative">
    <u-icon
      :name="state.statusImgObj[detailInfo.appealStatus]"
      class="absolute right-[20px] top-[20px]"
      size="60"
    ></u-icon>
    <Description
      label="申诉人"
      :value="detailInfo.appealName || detailInfo.nickName"
    />
    <Description label="签到时间" :value="detailInfo.signTime" />
    <Description
      label="异常类型"
      :value="state.exceptionTypeObj[detailInfo.exceptionType]"
    />
    <Description label="申诉原因" :value="detailInfo.appealReason" />
    <!-- <Upload :disabled="true" :value="detailInfo.filePathList" /> -->
    <Description
      label="审批人"
      :value="
        (detailInfo.auditName || detailInfo.approvalName) +
        (detailInfo.job ? ' (检察官)' : ' (民警)')
      "
    />
    <template v-if="[1, 2].includes(detailInfo.appealStatus)">
      <Description label="审批时间" :value="detailInfo.approvalTime" />
      <Description
        label="审批结果"
        :value="detailInfo.appealStatus == '1' ? '通过' : '拒绝'"
      />
      <Description label="审批意见" :value="detailInfo.approvalOpinion" />
    </template>
    <template
      v-if="detailInfo.appealStatus == '0' && userStore.userInfo.type == '3'"
    >
      <Description label="审批意见" bold>
        <template #value>
          <view class="font-normal">
            <up-textarea
              v-model="state.approvalOpinion"
              placeholder="请输入审批意见"
              count
              maxlength="200"
            ></up-textarea>
          </view>
        </template>
      </Description>
      <view class="flex justify-between mt-[40px] gap-10">
        <up-button text="拒绝" shape="circle" @click="onSubmit(2)"></up-button>
        <up-button
          type="primary"
          text="同意"
          shape="circle"
          @click="onSubmit(1)"
        ></up-button>
      </view>
    </template>
  </view>
</template>

<script setup>
import Description from "@/components/Description";
// import Upload from "@/components/Upload";
import { reactive, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { useUserStore } from "@/stores/modules/user";
const userStore = useUserStore();
const detailInfo = ref({});
const state = reactive({
  signAppealId: "",
  approvalOpinion: "",
  exceptionTypeObj: {
    0: "定位异常",
  },
  statusImgObj: {
    0: "../../../static/image/pending.png",
    1: "../../../static/image/agreed.png",
    2: "../../../static/image/refused.png",
  },
});
const onSubmit = async (appealStatus) => {
  const { retCode, retMessage } = await uni.Request.signAppealApproval({
    signAppealId: state.signAppealId,
    approvalOpinion: state.approvalOpinion,
    appealStatus: appealStatus,
  });
  if (retCode == "000") {
    uni.showToast({
      icon: "none",
      title: retMessage,
    });
    uni.navigateBack();
  }
};
onLoad(async (e) => {
  state.signAppealId = e.id;
  const { retCode, result } = await uni.Request.getSignAppealInfo({
    signAppealId: e.id,
  });
  if (retCode == "000") {
    detailInfo.value = result;
    if (result.appealStatus == "0") {
      uni.setNavigationBarTitle({
        title: "签到申诉",
      });
    }
  }
});
</script>

<style></style>
