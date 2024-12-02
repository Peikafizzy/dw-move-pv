<template>
	<view class="">
		<up-avatar :src="url" :size="size" :shape="shape" @click="state.show =true"></up-avatar>
		<up-action-sheet :actions="state.actList" title="上传头像" :show="state.show" cancelText="取消"
			@close="state.show =false"></up-action-sheet>
	</view>
</template>

<script setup>
	import {
		reactive
	} from 'vue';
	import defaultImg from '@/static/image/defaultPeople.png'
	const props = defineProps({
		url:{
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
			name: '从相册选择'
		}, {
			name: '拍照'
		}]
	})
</script>

<style>
</style>