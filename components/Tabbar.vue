<template>
	<view class="">
		<up-tabbar :value="globalStore.selectTab" zIndex="999">
			<up-tabbar-item v-for="item in tabbarList" :text="item.title" :icon="item.icon" :name="item.name"
				@click="changeTab(item)"></up-tabbar-item>
		</up-tabbar>
	</view>
</template>

<script setup>
	import {
		useGlobalStore
	} from '@/stores/modules/global'
	import {
		useUserStore
	} from '@/stores/modules/user'
	const userStore = useUserStore()
	const globalStore = useGlobalStore()
	import {
		ref,
		computed
	} from 'vue';
	const changeTab = (item) => {
		uni.switchTab({
			url: item.path
		})
		globalStore.setGlobalState('selectTab', item.name)
		// setTimeout(() => {
		// }, 500)

	}
	const tabbarList = computed(() => {
		return [{
				title: '首页',
				icon: 'home',
				name: '0',
				type: '0,1',
				path: '/pages/home/index'
			},
			{
				title: '消息',
				icon: 'email',
				name: '1',
				type: '1',
				path: '/pages/message/index'
			},
			{
				title: '管控列表',
				icon: 'file-text',
				name: '2',
				type: '0',
				path: '/pages/control/index'
			},
			{
				title: '我的',
				icon: 'account',
				name: '3',
				type: '0,1',
				path: '/pages/my/index'
			},
		].filter(item => item.type.includes(userStore.userInfo.type))
	})
</script>

<style>
</style>