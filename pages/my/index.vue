<template>
	<view class="flex flex-col items-center">
		<view class="absolute h-[200px] w-full bg-[#00aaff] rounded-b-[24px]">
		</view>
		<uploadImg class="my-[20px]" />
		<up-cell-group :border="false">
			<view class="text-[18px] font-bold pt-[20px] px-[10px]">
				基本信息
			</view>
			<up-cell size="large" title="姓名" value="内容" :border="false"></up-cell>
			<up-cell size="large" title="性别" value="内容" :border="false"></up-cell>
			<up-cell size="large" title="身份证号" value="内容" :border="false"></up-cell>
			<up-cell size="large" title="手机号" value="内容" :border="false" isLink @click="changePhone"></up-cell>
			<up-cell size="large" title="居住地点" value="内容" :border="false"></up-cell>
			<up-cell size="large" title="人脸采集" value="内容" :border="false" isLink></up-cell>
			<up-cell size="large" title="决定机关" value="内容" :border="false"></up-cell>
			<up-cell size="large" title="监管人" value="内容" :border="false"></up-cell>
			<up-cell size="large" title="取保候审周期" value="内容" :border="false"></up-cell>
			<up-cell size="large" title="活动/禁止区域" value="内容" :border="false" isLink></up-cell>
		</up-cell-group>
		<view class="w-[300px] my-[20px]">
			<up-button shape="circle" color="#333" @click="logout">退出登录</up-button>
		</view>
		<Tabbar :type="userStore.userInfo.type"></Tabbar>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref,
		computed
	} from 'vue';
	import Tabbar from '@/components/Tabbar';
	import uploadImg from '@/components/uploadImg';
	import {
		useUserStore
	} from '@/stores/modules/user'
	const userStore = useUserStore()
	const info = ref({
		url: '@/static/icon/people.png'
	})
	const state = reactive({

	})
	const changePhone = ()=>{
		uni.navigateTo({
			url:'/pages/my/changePhone'
		})
	}
	const logout = () => {
		uni.showModal({
			content: '是否退出登录',
			success(res) {
				if (res.confirm) {
					
					uni.reLaunch({
						url: '/pages/login/index'
					})
				}
			}
		})
	}
</script>

<style lang="scss">
	:deep(.u-cell-group__wrapper) {
		background-color: #fff;
		border-radius: 10px;
		width: 90vw;
		border: 1px solid #eee;
	}
</style>