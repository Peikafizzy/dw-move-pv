<template>
  <view class="p-[16px] bg-white">
    <Description label="取保候审人" :value="detailInfo.nickName" />
    <Description label="传唤时间" :value="detailInfo.callTime" />
    <Description label="传唤地点">
      <template #value>
        <view class="flex justify-between">
          <view class="">
            {{ detailInfo.address }}
          </view>
          <view class="text-[#0055ff] font-normal" v-if="detailInfo.positionX">
            <u-icon
              name="../../static/icon/guide.png"
              size="24"
              @click="toMap"
            ></u-icon>
          </view>
        </view>
      </template>
    </Description>
    <Description label="传唤内容" :value="detailInfo.callContent" />
    <Upload :disabled="true" :value="detailInfo.filePathList" />
    <template v-if="detailInfo.callStatus != '0'">
      <u-line></u-line>
      <view class="">
        <view class="text-[18px] font-bold my-[20px]"> 流程 </view>
        <view class="flex w-full gap-16">
          <view class="w-[60px] h-[60px] rounded-[6px] relative">
            <!-- <image src="../../static/logo.png" mode="" class="w-[60px] h-[60px] rounded-[6px]">
						</image> -->
            <up-avatar
              :src="uni.BASE_FILE_URL + detailInfo.chargeAvatar"
              :size="60"
              shape="square"
            ></up-avatar>
            <u-icon
              name="checkmark-circle-fill"
              color="#55aaff"
              size="20"
              class="absolute right-[-4px] z-10 top-[-4px]"
            ></u-icon>
          </view>
          <view
            class="flex-1 flex flex-col justify-between gap-20 text-[13px] text-[#999]"
          >
            <view class="">
              <text class="text-[16px] font-bold text-[#333]">{{
                detailInfo.callName
              }}</text>
              ({{ detailInfo.job ? "检察官" : "民警" }})
            </view>
            <view class="">
              {{ detailInfo.createTime }}
            </view>
          </view>
          <view class="text-[#00aaff] text-right mt-[16px]"> 发起申请 </view>
        </view>
        <view class="h-[30px] w-[60px] px-[16px] py-[10px]">
          <up-line direction="col" color="#999"></up-line>
        </view>
        <view class="flex w-full gap-16">
          <view class="w-[60px] h-[60px] rounded-[6px] relative">
            <!-- <image src="../../static/logo.png" mode="" class="w-[60px] h-[60px] rounded-[6px]">
						</image> -->
            <up-avatar
              :src="uni.BASE_FILE_URL + detailInfo.avatar"
              :size="60"
              shape="square"
            ></up-avatar>
            <u-icon
              name="checkmark-circle-fill"
              color="#55aaff"
              size="20"
              class="absolute right-[-4px] z-10 top-[-4px]"
              v-if="detailInfo.callStatus == '1'"
            ></u-icon>
            <u-icon
              name="close-circle-fill"
              color="#f00000"
              size="20"
              class="absolute right-[-4px] z-10 top-[-4px]"
              v-if="[2, 3].includes(detailInfo.callStatus)"
            ></u-icon>
          </view>
          <view
            class="flex-1 flex flex-col justify-between gap-20 text-[13px] text-[#999]"
          >
            <view class="">
              <text class="text-[16px] font-bold text-[#333]">{{
                detailInfo.nickName
              }}</text>
              (羁押人员)
            </view>
            <view class="">
              {{ detailInfo.handleTime }}
            </view>
            <view
              class="bg-[#eee] rounded-[6px] py-[4px] px-[6px]"
              v-if="detailInfo.description"
            >
              {{ detailInfo.description }}
            </view>
          </view>
          <view
            class="text-[#00aaff] text-right mt-[16px]"
            v-if="detailInfo.callStatus == '1'"
          >
            已接受
          </view>
          <view
            class="text-[#f00] text-right mt-[16px]"
            v-if="[2, 3].includes(detailInfo.callStatus)"
          >
            {{ detailInfo.callStatus == "2" ? "已拒绝" : "未响应" }}
          </view>
        </view>
      </view>
    </template>
    <template
      v-if="detailInfo.callStatus == '0' && userStore.userInfo.type == '5'"
    >
      <up-form
        :model="form"
        :rules="rules"
        ref="formRef"
        labelPosition="top"
        labelWidth="200"
      >
        <up-form-item label="说明" prop="description" borderBottom required>
          <up-textarea
            v-model="form.description"
            placeholder="请输入说明"
            count
            maxlength="200"
          ></up-textarea>
        </up-form-item>
      </up-form>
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
import { ref, reactive } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { useUserStore } from "@/stores/modules/user";
import Upload from "@/components/Upload";
import Description from "@/components/Description";
const userStore = useUserStore();
const formRef = ref();
const form = reactive({
  description: "",
  callRecordId: "",
});
const rules = ref({
  description: [
    {
      type: "string",
      required: true,
      message: "请输入说明",
      trigger: ["blur", "change"],
    },
  ],
});
const detailInfo = ref({
  fileList: [
    {
      url: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img",
    },
    {
      url: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img",
    },
  ],
});
const toMap = () => {
  uni.navigateTo({
    url: `/pages/map/index?longitude=${detailInfo.value.positionX}&latitude=${detailInfo.value.positionY}`,
  });
};
const onSubmit = async (type) => {
  const valid = await formRef.value.validate();
  if (valid) {
    const { retCode, result } = await uni.Request.callHandle({
      callRecordId: form.callRecordId,
      description: form.description,
      callResult: type,
    });
    if (retCode == "000") {
      uni.showToast({
        icon: "none",
        title: "操作成功",
      });
      uni.navigateBack({
        delta: 1,
      });
    }
  }
};
onLoad(async (e) => {
  form.callRecordId = e.id;
  let api = {
    3: uni.Request.callAuditDetail,
    5: uni.Request.callDetail,
  };
  const { retCode, result } = await api[userStore.userInfo.type]({
    callRecordId: e.id,
  });
  if (retCode == "000") detailInfo.value = result;
  if (userStore.userInfo.type == "5" && detailInfo.value.callStatus == "0")
    uni.setNavigationBarTitle({
      title: "立即处理",
    });
});
</script>

<style></style>
