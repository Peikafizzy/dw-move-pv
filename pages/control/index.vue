<template>
	<view class="">
		234324
		<Tabbar :type="userStore.userInfo.type"></Tabbar>
	</view>
</template>

<script setup>
	import Tabbar from '@/components/Tabbar';
	import {
		useUserStore
	} from '@/stores/modules/user'
	const userStore = useUserStore()
</script>

<style>
</style>