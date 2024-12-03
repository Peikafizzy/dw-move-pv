<template>
	<view class=" flex justify-center items-center h-[80vh]">
		<up-empty :mode="mode" :text="text" />
	</view>
</template>

<script setup>
const props = defineProps({
	text:{
		type:String,
		default:'暂无数据'
	},
	mode:{
		type:String,
		default:'data'
	}
})
</script>

<style>
</style>