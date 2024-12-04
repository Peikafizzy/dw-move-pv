<template>
	<view class="flex flex-col items-center">
		<view class="absolute h-[200px] w-full bg-[#00aaff] rounded-b-[24px]">
		</view>
		<uploadImg class="my-[20px]" />
		<up-cell-group :border="false">
			<view class="text-[18px] font-bold pt-[20px] px-[10px]">
				基本信息
			</view>
			<up-cell size="large" title="姓名" value="张伟" :border="false"></up-cell>
			<up-cell size="large" title="性别" value="男" :border="false"></up-cell>
			<up-cell size="large" title="身份证号" value="35215442154215235" :border="false" v-if="cellAuth('1')"></up-cell>
			<up-cell size="large" title="单位" value="厦门市人民检察院" :border="false" v-if="cellAuth('0')"></up-cell>
			<up-cell size="large" title="职务" value="检察官" :border="false" v-if="cellAuth('0')"></up-cell>
			<up-cell size="large" title="手机号" value="13445445344" :border="false" isLink @click="changePhone"></up-cell>
			<up-cell size="large" title="居住地点" value="厦门集美区" :border="false" v-if="cellAuth('1')"></up-cell>
			<up-cell size="large" title="人脸采集" value="未录入" :border="false" isLink v-if="cellAuth('1')"></up-cell>
			<up-cell size="large" title="决定机关" value="厦门市人民检察院" :border="false" v-if="cellAuth('1')"></up-cell>
			<up-cell size="large" title="监管人" value="余飞" :border="false" v-if="cellAuth('1')"></up-cell>
			<up-cell size="large" title="取保候审周期" value="2024/11/1-2024/11/30" :border="false"
				v-if="cellAuth('1')"></up-cell>
			<up-cell size="large" title="活动/禁止区域" value="详情" :border="false" isLink v-if="cellAuth('1')"></up-cell>
		</up-cell-group>
		<view class="w-[300px] mt-[40px]">
			<up-button shape="circle" color="#333" @click="show=true">退出登录</up-button>
		</view>
		<Tabbar :type="userStore.userInfo.type"></Tabbar>
		<up-modal :show="show" title="是否退出登录" @cancel="show=false" :showCancelButton="true" content=''
			@confirm="logout"></up-modal>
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
	import {
		useGlobalStore
	} from '@/stores/modules/global'
	const globalStore = useGlobalStore()
	const userStore = useUserStore()
	const info = ref({
		url: '@/static/icon/people.png'
	})
	const changePhone = () => {
		uni.navigateTo({
			url: '/pages/my/changePhone'
		})
	}
	const show = ref(false)
	const cellAuth = (type) => {
		return type == userStore.userInfo.type
	}
	const logout = () => {
		globalStore.setGlobalState('selectTab', '0')
		show.value = false
		uni.reLaunch({
			url: '/pages/login/index'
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