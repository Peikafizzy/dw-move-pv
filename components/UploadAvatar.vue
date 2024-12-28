<template>
	<view class="">
		<up-avatar :src="state.url||url" :size="size" :shape="shape" @click="openImagePicker"></up-avatar>
	</view>
</template>

<script setup>
	import {
		reactive
	} from 'vue';
	import { BASE_URL } from '@/config'
	const emit = defineEmits('upload')
	const props = defineProps({
		url: {
			type: String,
			default: ''
		},
		size: {
			type: String,
			default: '60'
		},
		shape: {
			type: String,
			default: 'circle'
		}
	})
	const state = reactive({
		show: false,
		url:'',
		actList: [{
			name: '从相册选择',
			key: '0'
		}, {
			name: '拍照',
			key: '1'
		}]
	})

	const openImagePicker = () => {
		uni.chooseImage({
			count: 1, // 默认选择一张图片
			success: function(res) {
				const tempFilePaths = res.tempFilePaths;
				console.log('选择的图片路径：', res,tempFilePaths[0]);
				uni.uploadFile({
					url: BASE_URL+'/sys/common/upload/5',
					filePath: tempFilePaths[0],
					name: 'file',
					success: function(res) {
						let newData = JSON.parse(res.data)
						if (newData.retCode === '000') {
							state.url = tempFilePaths[0]
							emit('upload', newData.result)
						} else {
							wx.showToast({
								title: newData.retMessage,
								icon: 'none'
							})
						}
					}
				})
				// 这里可以进一步的处理图片，如上传等
			},
			fail: function(err) {
				console.log('打开相册失败', err);
			}
		});
	}
</script>

<style>
</style>