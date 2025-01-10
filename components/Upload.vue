<template>
  <view class="">
    <up-upload
      :fileList="fileList"
      @afterRead="afterRead"
      @oversize="overSize"
      @delete="deletePic"
      :maxSize="limitSize"
      :deletable="!disabled"
      name="1"
      :multiple="multiple"
      :maxCount="max"
      v-if="type == 1"
    >
      <view
        class="bg-[#eee] h-[80px] w-[80px] icon flex justify-center items-center"
        v-if="!disabled"
      >
        <u-icon name="camera" size="36"></u-icon>
      </view>
    </up-upload>
    <up-button
      icon="folder"
      text="选择文件上传"
      type="primary"
      size="small"
      v-if="type == 0 && !disabled"
      @click="chooseFile"
    ></up-button>
    <view class="" v-if="type == 0 && disabled"> 文件 </view>
  </view>
</template>

<script setup>
import { ref, watch } from "vue";
import { BASE_URL, BASE_FILE_URL } from "@/config";
const props = defineProps({
  // 文件列表
  value: {
    type: Array,
    require: true,
  },
  // 上传文件的类型，0：任意，1：图片
  type: {
    type: Number,
    default: 1,
  },
  // 最多上传的文件数
  max: {
    type: Number,
    default: 1,
  },
  //可接受文件类型 例 .png,.pdf,.jpg
  accessList: {
    type: String,
    default: "",
  },
  // 图片大小限制-单位KB
  limitSize: {
    type: Number,
    default: 1024 * 1024 * 10,
  },
  // 禁用上传
  disabled: {
    type: Boolean,
    default: false,
  },
  //是否可一次上传多项
  multiple: {
    type: Boolean,
    default: true,
  },
  //不同功能最后一位不同
  pathType: {
    type: Number,
    default: 1,
  },
});
const emit = defineEmits(["update:value"]);
const fileList = ref([]);

// 监听value变化,用于反显图片
watch(
  () => props.value,
  (newVal) => {
    if (newVal && newVal.length) {
      fileList.value = newVal.map((url) => ({
        url: BASE_FILE_URL + url,
        status: props.disabled ? "" : "success",
        message: "",
        type: "image",
      }));
    } else {
      fileList.value = [];
    }
  },
  { immediate: true }
);

// 删除图片
const deletePic = (event) => {
  fileList.value.splice(event.index, 1);
  emit(
    "update:value",
    fileList.value.map((item) => item.url?.replace(BASE_FILE_URL, ""))
  );
};

const overSize = () => {
  console.log(props.limitSize);
  uni.showToast({
    icon: "none",
    title: "文件不可大于" + props.limitSize / 1024 / 1024 + "MB",
  });
};

// 新增图片
const afterRead = async (event) => {
  // 当设置 mutiple 为 true 时, file 为数组格式，否则为对象格式
  let lists = [].concat(event.file);
  let fileListLen = fileList.value.length;
  lists.map((item) => {
    fileList.value.push({
      ...item,
      status: "uploading",
      message: "上传中",
    });
  });
  for (let i = 0; i < lists.length; i++) {
    const result = await uploadFilePromise(lists[i].url);
	if(result){
		let item = fileList.value[fileListLen];
		console.log(result);
		fileList.value.splice(fileListLen, 1, {
		  ...item,
		  status: "success",
		  message: "",
		  url: result,
		});
		emit(
		  "update:value",
		  fileList.value.map((item) => item.url?.replace(BASE_FILE_URL,''))
		);
		fileListLen++;
	}else{
		console.log(123);
		fileList.value.pop()
	}
    
  }
};

const chooseFile = () => {
  uni.chooseMessageFile({
    count: 1,
    extension: props.accessList,
    success: function ({ tempFiles }) {
      console.log(props.accessList);
      // that.fileName = tempFiles[0].name
      const size = tempFiles[0].size / 1024 / 1024; // 计算文件大小（单位：M）
      const extension = tempFiles[0].path.split(".").pop();
      const arr = props.accessList; // 允许的图片格式列表
      if (size > props.limitSize) {
        uni.showToast({
          title: `文件大小不能超过${props.limitSize}M`,
          icon: "none",
        });
      } else if (extension && !arr.includes(extension)) {
        uni.showToast({
          title: "文件格式仅支持" + props.accessList.join(","),
          icon: "none",
        });
      } else {
        tempFiles.map((e) => {
          uploadFilePromise(e.path);
        });
      }
    },
  });
};

const uploadFilePromise = (url) => {
  return new Promise((resolve, reject) => {
    let a = uni.uploadFile({
      url: BASE_URL + "/sys/common/upload/" + props.pathType,
      filePath: url,
      name: "file",
      success: (res) => {
        setTimeout(() => {
			let data = JSON.parse(res.data)
          if (data.retCode == '000')
          resolve(data.result);
		  else{
			  uni.showToast({
			  	icon:'none',
			  			title:data.retMessage
			  })
			  resolve(false);
		  }
        }, 1000);
      },
    });
  });
};
</script>

<style scoped>
.icon {
  width: 80px;
}
</style>
