<template>
  <view class="pt-[20px]">
    <template v-if="!detailInfo.type">
      <view class="text-center text-[16px] font-bold mb-[15px]">
        {{ detailInfo.title }}
      </view>
      <view class="m-[10px]">
        犯罪类型：{{ accusationTypeObj[detailInfo.accusationType] }}
      </view>
      <view class="m-[10px]"> 发布机关：{{ detailInfo.publishUnitName }} </view>
      <up-parse :content="detailInfo.content"></up-parse>
    </template>
    <template v-else>
      <video
        class="w-full"
        :show-mute-btn="true"
        :src="uni.BASE_FILE_URL + detailInfo.videoPath"
      ></video>
      <view class="text-[16px] font-bold m-[10px]">
        {{ detailInfo.title }}
      </view>
      <view class="m-[10px]">
        犯罪类型：{{ accusationTypeObj[detailInfo.accusationType] }}
      </view>
      <view class="m-[10px]"> 发布机关：{{ detailInfo.publishUnitName }} </view>
    </template>
  </view>
</template>

<script setup>
import { ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
const accusationTypeObj = ref({
  0: "危害国家安全罪",
  1: "危害公共安全罪",
  2: "破坏社会主义经济秩序罪",
  3: "侵犯公民人身权利",
  4: "民主权利罪",
  5: "侵犯财产罪",
  6: "妨害社会管理秩序罪",
  7: "危害国防利益罪",
  8: "贪污贿赂罪",
  9: "渎职罪",
  10: "军人违反职责罪",
  11: "一般违法",
  12: "其他",
  13: "旧刑法罪名",
});
const detailInfo = ref({});
onLoad(async (e) => {
  uni.Request.caseAddReadNum({
    caseId: e.id,
  });
  const { retCode, result } = await uni.Request.caseDetail({
    caseId: e.id,
  });
  if (retCode == "000") detailInfo.value = result;
});
</script>

<style></style>
