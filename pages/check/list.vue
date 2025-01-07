<template>
  <view class="">
    <up-navbar title="我的抽查" placeholder>
      <template #left>
        <view class="u-nav-slot flex">
          <up-icon name="arrow-left" size="19" @click="back"></up-icon>
        </view>
      </template>
      <template #right>
        <view class="text-[#55aaff]" @click="toRecord"> 抽查记录 </view>
      </template>
    </up-navbar>
    <view>
      <up-search
        placeholder="取保候审人姓名"
        maxlength="20"
        v-model="state.nickName"
        :showAction="false"
        class="pt-[10px] px-[10px]"
        @search="onSearch(state.nickName)"
      ></up-search>
      <scroll-view
        class="h-[90vh]"
        scroll-y
        @scrolltolower="scrolltolower"
        v-if="state.list.length"
      >
        <view
          class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] pb-[24px] flex items-center"
          v-for="item in state.list"
          :key="item"
          @click="toDeal(item)"
        >
          <!-- <image src="@/static/image/1.png" mode="" class="w-[72px] h-[72px] rounded-[4px] mr-[10px]"></image> -->
          <up-avatar
            :src="uni.BASE_FILE_URL + item.avatar"
            :size="72"
            shape="square"
            class="mr-[10px]"
          ></up-avatar>
          <view class="flex-1">
            <view>
              <text class="font-bold text-[18px] text-[#333]">{{
                item.nickName
              }}</text>
              <text> ({{ item.accusationTypeStr }})</text>
            </view>
            <view class="my-[10px]">
              上次抽查时间：{{ item.newestCheckTime || "--" }}
            </view>
            <view class="my-[10px]">
              共进行{{ item.totalCheckNum }}次抽查，{{
                item.errorCheckNum
              }}次异常
            </view>
            <view class="">
              <view
                class="absolute right-[10px] bottom-[10px] text-[#f00]"
                :style="{ color: item.responseStatus ? '#f00' : '#999' }"
                v-if="item.spotCheckRecordId"
              >
                结束抽查
              </view>
              <view
                class="absolute right-[10px] bottom-[10px] text-[#0055ff]"
                v-else
              >
                开始抽查
              </view>
            </view>
          </view>
        </view>
        <up-loadmore :status="state.loadStatus" />
      </scroll-view>
      <Empty text="暂无取保候审人员" v-else />
    </view>
    <up-modal
      :show="state.show"
      title="是否开始抽查"
      @cancel="state.show = false"
      :showCancelButton="true"
      content=""
      @confirm="onStart"
    ></up-modal>
  </view>
</template>

<script setup>
import { reactive, ref, getCurrentInstance } from "vue";
import { onShow } from "@dcloudio/uni-app";
import Empty from "@/components/Empty";
let { ctx: that } = getCurrentInstance();
const keyword = ref("");
const state = reactive({
  list: [],
  pageNum: 1,
  userId: "",
  loadStatus: "loadmore",
  show: false,
});
const back = () => {
  uni.navigateBack({
    delta: 1,
  });
};
const toDeal = (item) => {
  // state.show =true
  if (item.spotCheckRecordId) {
    if (!item.responseStatus) return;
    uni.navigateTo({
      url: "/pages/check/finish?id=" + item.spotCheckRecordId,
    });
  } else {
    state.userId = item.userId;
    state.show = true;
  }
};
const onStart = async () => {
  const { retCode, retMessage } = await uni.Request.startCheck({
    userId: state.userId,
  });
  if (retCode == "000") {
    uni.showToast({
      icon: "none",
      title: retMessage,
    });
    state.show = false;
    onSearch();
  }
};
const onSearch = (nickName) => {
  state.list = [];
  state.pageNum = 1;
  getList(nickName);
};
const getList = async (nickName) => {
  state.loadStatus = "loading";
  const { retCode, result } = await uni.Request.listNonCustodialPage({
    pageSize: "6",
    nickName: nickName,
    pageNumber: state.pageNum,
  });
  if (retCode == "000") {
    console.log(11, result);
    state.loadStatus = "loadmore";
    if (result && result.records.length) {
      state.list.push(...result.records);
    } else {
      state.loadStatus = "nomore";
    }
    console.log(state.list);
  }
};
const scrolltolower = () => {
  if (state.loadStatus !== "loadmore") return;
  state.pageNum += 1;
  getList();
};
const toRecord = () => {
  getList();
  uni.navigateTo({
    url: "/pages/check/index",
  });
};
onShow(() => {
  onSearch();
});
</script>

<style></style>
