<template>
	<view class="">
		<up-avatar :src="url" :size="size" :shape="shape" @click="openImagePicker"></up-avatar>
	</view>
</template>

<script setup>
	import {
		reactive
	} from 'vue';
	import defaultImg from '@/static/image/defaultPeople.png'
	const props = defineProps({
		url: {
			type: String,
			default: defaultImg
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
				console.log('选择的图片路径：', tempFilePaths[0]);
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