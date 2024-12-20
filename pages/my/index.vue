<template>
	<view class="flex flex-col items-center">
		<view class="absolute h-[200px] w-full bg-[#00aaff] rounded-b-[24px]">
		</view>
		<UploadAvatar class="my-[20px]" />
		<up-cell-group :border="false">
			<view class="text-[18px] font-bold pt-[20px] px-[10px]">
				基本信息
			</view>
			<up-cell size="large" title="姓名" value="张伟" :border="false"></up-cell>
			<up-cell size="large" title="性别" value="男" :border="false"></up-cell>
			<up-cell size="large" title="身份证号" value="35215442154215235" :border="false" v-if="cellAuth('5')"></up-cell>
			<up-cell size="large" title="单位" value="厦门市人民检察院" :border="false" v-if="cellAuth('3')"></up-cell>
			<up-cell size="large" title="职务" value="检察官" :border="false" v-if="cellAuth('3')"></up-cell>
			<up-cell size="large" title="手机号" value="13445445344" :border="false" isLink @click="changePhone"></up-cell>
			<up-cell size="large" title="居住地点" value="厦门集美区" :border="false" v-if="cellAuth('5')"></up-cell>
			<up-cell size="large" title="人脸采集" value="未录入" :border="false" isLink v-if="cellAuth('5')"
				@click="enterH5FaceVerify"></up-cell>
			<up-cell size="large" title="决定机关" value="厦门市人民检察院" :border="false" v-if="cellAuth('5')"></up-cell>
			<up-cell size="large" title="监管人" value="余飞" :border="false" v-if="cellAuth('5')"></up-cell>
			<up-cell size="large" title="取保候审周期" value="2024/11/1-2024/11/30" :border="false"
				v-if="cellAuth('5')"></up-cell>
			<up-cell size="large" title="活动/禁止区域" value="详情" :border="false" isLink v-if="cellAuth('5')"></up-cell>
		</up-cell-group>
		<view class="w-[300px] mt-[40px]">
			<up-button shape="circle" color="#333" @click="show=true">退出登录</up-button>
		</view>
		<up-modal :show="show" title="是否退出登录" @cancel="show=false" :showCancelButton="true" content=''
			@confirm="logout"></up-modal>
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
	import UploadAvatar from '@/components/UploadAvatar';
	import {
		useUserStore
	} from '@/stores/modules/user'
	import {
		useGlobalStore
	} from '@/stores/modules/global'
	const globalStore = useGlobalStore()
	const userStore = useUserStore()
	// const h5FaceVerifyPlugin  = uni.requireNativePlugin('DC-WBH5FaceVerifyService');
	const info = ref({
		url: '@/static/icon/people.png'
	})
	const show = ref(false)
	const changePhone = () => {
		uni.navigateTo({
			url: '/pages/my/changePhone'
		})
	}
	const cellAuth = (type) => {
		return type == userStore.userInfo.type
	}
	const enterH5FaceVerify = async() => {
		console.log(h5FaceVerifyPlugin);
		let url = "https://kyc1.qcloud.com/api/web/login?appId=TIDAlVSg&version=1.0.0&nonce=7hppt3l3ftn5820dkhkk49iu0908s73e&orderNo=p9hiksb3fqcuqzm0fozb34nlhzc9rc8l&faceId=tx1196444169965d7cf3816095010926&url=http://se.rohest.cn&from=App&userId=512ccfabf286a320facf6d1b4962a6f1&sign=AB7FC5E52979A78ECC717443079AF133C119F662&redirectType=1"; //拉起h5刷脸的url
		let thirdurl = "/pages/my/index"; //h5刷脸完成后要跳转的接入方的url，这个接入方填写自己的url
		const res = await h5FaceVerifyPlugin.startH5FaceVerify({
			h5faceurl: url,
			h5thirdurl: thirdurl
		}, result => {
			
			console.log(result, "H5刷脸后跳转到thirdurl所在h5页面的回调");
			h5FaceVerifyPlugin.destroyH5Activity(null); //调用关闭插件的webView.
			//uniapp todo 接入方自己的逻辑

		}, result => {
			//这里是终端接受h5页面的消息回调。uniapp与h5页面两者通信可通过这个回调作为中间桥接实现。
			//注意：约定h5页面和webView通信通过JavaScriptInterface接口和JavaScript进行交互。
			//在H5页面中使用window.tencentApi.postMessage的方式来调用这个方法，参数为String类型。
			//如果是jsonobject需要转String
			console.log(result, "自定义回调");
			//uniapp todo 接入方自己的逻辑
		});
		console.log(11111,res);
		console.log("click=======意愿性刷脸====>startH5FaceVerify");
		uni.reLaunch({
			url:'/pages/home/index'
		})
	}
	const logout = () => {
		globalStore.setGlobalState('selectTab', '0')
		userStore.setToken('')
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