<template>
  <view class="">
    <template v-if="state.selectTab == '0'">
      <up-sticky>
        <view
          class="flex gap-10 py-[4px] px-[10px] bg-white"
          v-if="userStore.userInfo.type == '5'"
        >
          <up-datetime-picker
            hasInput
            v-model="searchFrom.signStartTime1"
            title="开始时间"
            mode="date"
            ref="dateRef"
            placeholder="开始时间"
            @confirm="state.onSearch"
            @click="state.setDefault(searchFrom.signStartTime1)"
          ></up-datetime-picker>
          <up-datetime-picker
            hasInput
            v-model="searchFrom.signEndTime1"
            title="结束时间"
            mode="date"
            ref="dateRef1"
            placeholder="结束时间"
            @confirm="state.onSearch(1)"
            @click="state.setDefault(searchFrom.signEndTime1, 1)"
          ></up-datetime-picker>
        </view>
        <template v-if="userStore.userInfo.type == '3'">
          <up-search
            placeholder="取保候审人姓名"
            v-model="state.nickName"
            maxlength="20"
            :showAction="false"
            class="pt-[10px] px-[10px]"
            @search="onSearch()"
          ></up-search>
          <up-datetime-picker
            hasInput
            v-model="searchFrom.date1"
            title="选择日期"
            class="w-[200px] m-[10px]"
            mode="date"
            ref="dateRef"
            placeholder="选择日期"
            @confirm="state.onSearch"
            @click="state.setDefault(searchFrom.date1)"
          ></up-datetime-picker>
        </template>
      </up-sticky>

      <scroll-view
        class="h-[80vh]"
        scroll-y
        @scrolltolower="scrolltolower"
        v-if="state.list.length"
      >
        <view
          class="m-[10px] p-[15px] bg-white rounded-[10px]"
          v-for="item in state.list"
          :key="item"
        >
          <view
            class="font-bold mb-[10px]"
            v-if="userStore.userInfo.type == '5'"
          >
            {{ item.createTime }}
          </view>
          <view
            class="font-bold mb-[10px]"
            v-if="userStore.userInfo.type == '3'"
          >
            {{ "张三" }}的签到记录
          </view>
          <up-steps
            :current="item.signRecordList.length - 1"
            activeIcon="checkmark-circle-fill"
            direction="column"
            activeColor="#969799"
          >
            <up-steps-item
              :title="state.fullName(subItem, index)"
              v-for="(subItem, index) in item.signRecordList"
              :key="subItem"
              iconSize="20"
              @click="toApply(subItem)"
            >
              <template #desc>
                <view
                  class="flex items-center bg-opacity-50 rounded-[10px] p-[8px]"
                  :style="{
                    color: state.colorObj[subItem.signStatus],
                    background: state.bgcolorObj[subItem.signStatus],
                  }"
                >
                  <view class="">
                    <u-icon
                      name="map-fill"
                      :color="state.colorObj[subItem.signStatus]"
                    ></u-icon>
                  </view>
                  <view class="text-[13px]">
                    <view v-if="subItem.signStatus == 2">{{
                      subItem.address
                    }}</view>
                    <view v-else>{{
                      state.statusObj[subItem.signStatus]
                    }}</view>
                    <view
                      >{{
                        `${subItem.scoreType ? "-" : "+"}${subItem.score}分`
                      }}
                    </view>
                  </view>
                </view>
              </template>
            </up-steps-item>
          </up-steps>
          <up-collapse :border="false" v-if="userStore.userInfo.type == '3'">
            <up-collapse-item
              title="其他时间签到记录"
              icon="clock"
              :border="false"
            >
              <view class="flex gap-10 my-[5px]" v-for="item in 3" :key="item">
                <u-icon name="map-fill"></u-icon>
                <text>17:00</text>
                <text>陕西省西安市长安区</text>
              </view>
            </up-collapse-item>
          </up-collapse>
        </view>
        <up-loadmore :status="state.loadStatus" />
      </scroll-view>
      <Empty text="暂无签到记录" v-else />
    </template>
    <template v-if="state.selectTab == '1'">
      <scroll-view
        class="h-[90vh]"
        scroll-y
        @scrolltolower="scrolltolower"
        v-if="state.list.length"
      >
        <view
          class="relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]"
          v-for="item in state.list"
          :key="item"
          @click="toDetail(item)"
        >
          <view
            class="absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]"
            :style="{
              color: state.colorObj[item.type],
              background: state.bgcolorObj[item.type],
            }"
          >
            {{ state.appealStatusObj[item.type] }}
          </view>
          <view class="font-bold text-[18px] text-[#333]">
            {{ item.nickName + "提交的签到申诉" }}
          </view>
          <view class="my-[10px]">
            {{ item.applyTime }}
          </view>
          <view class="my-[5px]"> 签到时间：{{ item.signTime }} </view>
          <view class="my-[5px]">
            异常类型：{{ state.exceptionTypeObj[item.exceptionType] }}
          </view>
          <view class="my-[5px]"> 申诉原因：{{ item.appealReason }} </view>
        </view>
        <up-loadmore :status="state.loadStatus" />
      </scroll-view>
      <Empty text="暂无申诉记录" v-else />
    </template>
    <up-tabbar
      :value="state.selectTab"
      @change="change"
      v-if="userStore.userInfo.type == '5'"
    >
      <up-tabbar-item text="统计" icon="home" name="0"></up-tabbar-item>
      <up-tabbar-item text="申诉" icon="email" name="1"></up-tabbar-item>
    </up-tabbar>
    <up-tabbar
      :value="state.selectTab"
      @change="change"
      v-if="userStore.userInfo.type == '3'"
    >
      <up-tabbar-item text="签到记录" icon="home" name="0"></up-tabbar-item>
      <up-tabbar-item text="签到申诉" icon="email" name="1"></up-tabbar-item>
    </up-tabbar>
  </view>
</template>

<script setup>
import { reactive, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { useUserStore } from "@/stores/modules/user";
import { moment, getTimestamp } from "../../utils/day";
import Empty from "@/components/Empty";
const userStore = useUserStore();
const searchFrom = reactive({
  signStartTime1: null,
  nickName:'',
  signEndTime1: null,
  signStartTime: undefined,
  signEndTime: undefined,
  date1:new Date(),
  date:moment(new Date(), 2)
});
const dateRef = ref("");
const dateRef1 = ref("");
const state = reactive({
  selectTab: "0",
  pageNum: 1,
  list: [],
  loadStatus: "loadmore",
  exceptionTypeObj: {
    0: "定位异常",
  },
  appealStatusObj: {
    0: "待处理",
    1: "已同意",
    2: "已拒绝",
  },
  list: [],
  colorObj: {
    0: "#f00",
    2: "#ffaa00",
    1: "#0055ff",
  },
  bgcolorObj: {
    0: "rgb(255,245,244)",
    2: "rgb(248,225,198)",
    1: "rgb(225,230,254)",
  },
  statusObj: {
    0: "未签到",
    2: "位置异常",
    1: "已签到",
  },
  fullName(item, index) {
    let arr = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
    return `第${arr[index]}次 ${item.signStartTime}~${item.signEndTime}`;
  },
  setDefault(value, type) {
    if (value) return;
    if (type) {
      dateRef1.value.updateColumnValue(moment(undefined, 2));
      dateRef1.value.innerValue = getTimestamp();
    } else {
      dateRef.value.updateColumnValue(moment(undefined, 2));
      dateRef.value.innerValue = getTimestamp();
    }
  },
  onSearch() {
    state.pageNum = 1;
    state.list = [];
	if(searchFrom.signEndTime1<searchFrom.signStartTime1&&searchFrom.signEndTime1){
		uni.showToast({
			icon: 'none',
			title: '结束时间不能早于开始时间'
		})
		searchFrom.signEndTime1 = undefined
		return
	}
    if (searchFrom.signStartTime1)
      searchFrom.signStartTime = moment(searchFrom.signStartTime1, 2);
    if (searchFrom.signEndTime1)
      searchFrom.signEndTime = moment(searchFrom.signEndTime1, 2);
	if(searchFrom.date1)
	searchFrom.date = moment(searchFrom.date1, 2);
    getList();
  },
});
const change = (e) => {
  state.selectTab = e;
  state.onSearch();
};
const getList = async () => {
  state.loadStatus = "loading";
  let api = {
    0: uni.Request.listSignPage,
    1: uni.Request.listSignAppealPage,
  };
  const { retCode, result } = await api[state.selectTab]({
    // ...searchFrom,
    signEndTime: searchFrom.signEndTime || undefined,
    signStartTime: searchFrom.signStartTime || undefined,
	date:searchFrom.date||undefined,
	nickName:searchFrom.nickName,
    pageSize: "6",
    pageNumber: state.pageNum,
  });
  if (retCode == "000") {
    state.loadStatus = "loadmore";
    if (result && result.records?.length) {
      state.list.push(...result.records);
    } else {
      state.loadStatus = "nomore";
    }
  }
};
const scrolltolower = () => {
  if (state.loadStatus !== "loadmore") return;
  state.pageNum += 1;
  getList();
};
const toDetail = (item) => {
  uni.navigateTo({
    url: "/pages/signIn/detail?id=" + item.signAppealId,
  });
};
const toApply = (item) => {
  if (item.signStatus == "2")
    uni.navigateTo({
      url: "/pages/signIn/apply?id=" + item.signRecordId,
    });
};
onShow(() => {
  state.onSearch();
});
</script>

<style lang="scss" scoped>
:deep(.u-steps-item__content--column) {
  margin-top: 0px !important;
  padding-bottom: 16px !important;
}
</style>
