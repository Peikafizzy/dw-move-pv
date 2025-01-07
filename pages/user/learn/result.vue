<template>
  <view class="flex flex-col items-center p-[16px]">
    <image
      :src="state.answerIncorrectlyNum ? badImg : smileImg"
      mode=""
      class="w-[100px] h-[100px] mt-[40px]"
    ></image>
    <view
      class="text-[18px] font-bold my-[30px]"
      v-if="!state.answerIncorrectlyNum"
    >
      恭喜你，所有的题目都答对了！继续保持优秀的表现！
    </view>
    <view class="text-[18px] font-bold my-[30px]" v-else>
      很遗憾，有{{ state.answerIncorrectlyNum }}道题答案错误，请再接再厉！
    </view>
    <view class="text-[#00aaff]" @click="toAnswer"> 重新答题 </view>
    <view class="w-full mt-[40px]" v-if="state.answerIncorrectlyNum">
      <view class="text-[18px] font-bold"> 答题详情 </view>
      <view
        class="p-[6px] my-[20px]"
        v-for="item in state.questionList"
        :key="item"
      >
        <view class="">
          <text class="text-[18px] font-bold">{{ item.questionName }}</text>
          <text class="text-[#999]">{{
            item.questionType ? " (多选)" : " (单选)"
          }}</text>
        </view>
        <view class="text-[#999] my-[20px]"> 来源：{{ item.source }} </view>
        <view
          class="bg-[#eee] p-[6px] my-[10px] rounded-[8px]"
          v-for="(subItem, subIndex) in item.optionList"
          :key="item.value"
          :class="{
            'bg-blue-400': item.myAnswerList.includes(state.options[subIndex]),
          }"
        >
          {{ state.options[subIndex] + ". " + subItem }}
        </view>
        <view class="font-bold py-[10px]">
          正确答案：{{ item.questionAnswerList.join("") }}
        </view>
        <view class="font-bold">
          我的答案：{{ item.myAnswerList.join("") }}
        </view>
        <view class="text-[#999] my-[10px]"> 答案解析 </view>
        <view class="text-[#999] p-[8px] bg-[#eee] rounded-[4px] text-[13px]">
          {{ item.analysis }}
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { reactive } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import smileImg from "@/static/image/smile.png";
import badImg from "@/static/image/bad.jpg";
const state = reactive({
  isSuccess: false,
  answerId: "",
  isMulit: false,
  answer: "B",
  answerIncorrectlyNum: 0,
  questionList: [],
  options: {
    0: "A",
    1: "B",
    2: "C",
    3: "D",
    4: "E",
    5: "F",
    6: "G",
    7: "H",
    8: "I",
    9: "J",
  },
});
const toAnswer = () => {
  uni.navigateTo({
    url: "/pages/user/learn/answer?id=" + state.answerId,
  });
};
onLoad(async (e) => {
  state.answerId = e.id;
  const { retCode, result } = await uni.Request.getAnswerDetail({
    answerId: e.id,
  });
  if (retCode == "000") {
    state.questionList = result.myAnswerDetailList;
    state.answerIncorrectlyNum = result.answerIncorrectlyNum;
  }
});
</script>

<style></style>
