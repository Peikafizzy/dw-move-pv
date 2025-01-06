<template>
  <view class="p-[16px] bg-white relative">
    <u-icon
      :name="
        state.statusImgObj[detailInfo.auditStatus || detailInfo.appealStatus]
      "
      class="absolute right-[20px] top-[20px]"
      size="60"
    ></u-icon>
    <Description
      label="申诉人"
      :value="detailInfo.appealName || detailInfo.nickName"
    />
    <Description
      label="签到时间"
      :value="detailInfo.signTime"
      v-if="userStore.userInfo.type == '5'"
    />
    <Description
      label="提交时间"
      :value="detailInfo.appealTime"
      v-if="userStore.userInfo.type == '3'"
    />
    <Description
      label="申诉事件"
      :value="detailInfo.appealEvent"
      v-if="userStore.userInfo.type == '3'"
    />
    <Description
      label="异常类型"
      :value="state.exceptionTypeObj[detailInfo.exceptionType]"
      v-if="userStore.userInfo.type == '5'"
    />
    <Description label="申诉原因" :value="detailInfo.appealReason" />
    <Upload :disabled="true" :value="detailInfo.filePathList" />
    <Description
      label="审批人"
      :value="
        (detailInfo.auditName || detailInfo.approvalName) +
        (detailInfo.job ? ' (检察官)' : ' (民警)')
      "
    />
    <template
      v-if="
        [1, 2].includes(detailInfo.auditStatus) ||
        [1, 2].includes(detailInfo.appealStatus)
      "
    >
      <Description
        label="审批时间"
        :value="detailInfo.auditTime || detailInfo.approvalTime"
      />
      <Description
        label="审批结果"
        :value="detailInfo.auditResult == '1' ? '通过' : '拒绝'"
        v-if="userStore.userInfo.type == '3'"
      />
      <Description
        label="审批结果"
        :value="detailInfo.appealStatus == '1' ? '通过' : '拒绝'"
        v-if="userStore.userInfo.type == '5'"
      />
      <Description
        label="审批意见"
        :value="detailInfo.auditOpinion || detailInfo.approvalOpinion"
      />
    </template>
    <template
      v-if="detailInfo.auditStatus == '0' && userStore.userInfo.type == '5'"
    >
      <Description label="审批意见" bold>
        <template #value>
          <view class="font-normal">
            <up-textarea
              v-model="state.auditOpinion"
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
import { reactive, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { useUserStore } from "@/stores/modules/user";
import Upload from "@/components/Upload";
const userStore = useUserStore();
const detailInfo = ref({});
const state = reactive({
  appealRecordId: "",
  auditOpinion: "",
  exceptionTypeObj: {
    0: "定位异常",
  },
  statusImgObj: {
    0: "../../../static/image/pending.png",
    1: "../../../static/image/agreed.png",
    2: "../../../static/image/refused.png",
  },
});
const onSubmit = async (auditResult) => {
  const { retCode, retMessage } = await uni.Request.handleAppealRecord({
    appealRecordId: state.appealRecordId,
    auditOpinion: state.auditOpinion,
    auditResult: auditResult,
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
  state.appealRecordId = e.id;
  let api = {
    3: uni.Request.appealRecordDetail,
    5: uni.Request.getSignAppealInfo,
  };
  const { retCode, result } = await uni.Request.appealRecordDetail({
    appealRecordId: e.id,
    // signAppealId: e.id
  });
  if (retCode == "000") detailInfo.value = result;
});
</script>

<style></style>
