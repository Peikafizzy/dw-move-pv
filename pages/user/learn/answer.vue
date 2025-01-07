<template>
  <view class="">
    <video
      class="w-full"
      v-if="currentItem.filePath"
      :src="uni.BASE_FILE_URL + currentItem.filePath"
    ></video>
    <view class="p-[16px]">
      <view class="">
        <text class="text-[18px] font-bold">{{
          currentItem.questionName
        }}</text>
        <text class="text-[#999]">{{
          currentItem.questionType ? " (多选)" : " (单选)"
        }}</text>
      </view>
      <view class="text-[#999] my-[20px]">
        来源：{{ currentItem.source }}
      </view>
      <view
        class="bg-[#eee] p-[6px] my-[10px] rounded-[8px]"
        v-for="item in currentItem.optionList"
        :key="item.sort"
        :class="{ 'bg-blue-400': currentItem.selected?.includes(item.sort) }"
        @click="state.onSelect(item)"
      >
        {{ state.options[item.sort] + ". " + item.questionOptionName }}
      </view>
      <view class="flex justify-between mt-[80px] gap-10">
        <up-button
          text="上一题"
          shape="circle"
          :disabled="state.index < 1"
          @click="state.index--"
        ></up-button>
        <up-button
          type="primary"
          text="完成答题"
          shape="circle"
          :disabled="!currentItem.selected?.length"
          @click="state.onSubmit"
          v-if="state.index == state.total - 1"
        ></up-button>
        <up-button
          :text="state.nextText"
          shape="circle"
          v-else
          :disabled="!currentItem.selected?.length"
          @click="state.index++"
        ></up-button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, reactive } from "vue";
import { onLoad } from "@dcloudio/uni-app";
const state = reactive({
  selected: [],
  questionList: [],
  answerId: "",
  index: 0,
  total: 0,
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
  nextText: computed(() => {
    return `下一题(${state.index + 1}/${state.total})`;
  }),
  onSelect(item) {
    if (!state.questionList[state.index].selected)
      state.questionList[state.index].selected = [];
    const index = state.questionList[state.index].selected.findIndex(
      (e) => item.sort == e
    );
    if (index > -1) state.questionList[state.index].selected.splice(index, 1);
    else if (currentItem.value.questionType)
      state.questionList[state.index].selected.push(item.sort);
    else state.questionList[state.index].selected = [item.sort];
  },
  async onSubmit() {
    let questionAnswerList = state.questionList.map((item) => {
      let answer = item.selected.map((subItem) => state.options[subItem]);
      return {
        questionId: item.questionId,
        myAnswerList: answer,
      };
    });
    const { retCode, result } = await uni.Request.saveAnswer({
      answerId: state.answerId,
      questionAnswerList: questionAnswerList,
    });
    if (retCode == "000")
      uni.redirectTo({
        url: "/pages/user/learn/result?id=" + state.answerId,
      });
  },
});
const currentItem = computed(() => {
  return state.questionList[state.index];
});
onLoad(async (e) => {
  state.answerId = e.id;
  const { retCode, result } = await uni.Request.answerDetail({
    answerId: e.id,
  });
  if (retCode == "000") {
    state.questionList = result.questionList;
    state.total = result.questionNum;
  }
});
</script>

<style></style>
