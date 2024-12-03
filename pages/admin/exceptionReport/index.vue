<template>
	<view class="">
		<up-search placeholder="取保候审人姓名" v-model="keyword" :showAction="false"></up-search>
		<Empty text="暂无异常报告" />
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue';
	import Empty from '@/components/Empty'
	const keyword = ref('')
</script>

<style>
</style>