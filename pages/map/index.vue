<template>
	<view class="h-full relative flex flex-col items-center">
		<map style="width: 100%; height: 100%;" :scale="13" :markers="map.marker" :latitude="map.latitude"
			:longitude="map.longitude">
		</map>
		<cover-view
			class="absolute bg-[#00aaff] bottom-[100px] w-[200px] py-[10px] rounded-[16px] text-center text-white"
			v-if="map.type=='1'" @click="enterH5FaceVerify">
			签到
		</cover-view>
	</view>
</template>
<script setup>
	import {
		onLoad
	} from '@dcloudio/uni-app'
	// #ifndef H5
	const h5FaceVerifyPlugin = uni.requireNativePlugin('DC-WBH5FaceVerifyService');
	// #endif
	import {
		reactive,
		ref,
		watch
	} from 'vue';
	const props = defineProps({
		position: {
			type: Object,
			default: {}
		}
	})
	import iconImg from '@/static/icon/locate.png'
	import {
		useUserStore
	} from '@/stores/modules/user'
	const userStore = useUserStore()
	const map = reactive({
		type: undefined,
		latitude: '24.48',
		longitude: '118.18',
		address: '',
		id: '',
		marker: []
	})
	const enterH5FaceVerify = async () => {
		const {
			retCode,
			result
		} = await uni.Request.getFaceCheckLink({
			userPhone: userStore.userInfo.userPhone,
			nickName: userStore.userInfo.nickName,
			idNumber: userStore.userInfo.idNumber
		})
		if (retCode == '000') {
			let orderNo = result.match(/orderNo=([^&]+)&/)[1]
			let url = result; //拉起h5刷脸的url
			let thirdurl = "http://se.rohest.cn"; //h5刷脸完成后要跳转的接入方的url，这个接入方填写自己的url
			h5FaceVerifyPlugin.startH5FaceVerify({
				h5faceurl: url,
				h5thirdurl: thirdurl
			}, result => {
				console.log(result, "H5刷脸后跳转到thirdurl所在h5页面的回调");
				uni.Request.queryFacialVerificationResults({
					userPhone: userStore.userInfo.userPhone,
					orderNo: orderNo,
					whetherSave: 0,
					getFile: '2'
				}).then(async res => {
					if (res.retCode == '000') {
						const {
							retCode,
							retMessage
						} = await uni.Request.checkHandle({
							spotCheckRecordId: map.id,
							positionX: map.longitude,
							positionY: map.latitude,
							address: 'fasfsf'
						})
						if (retCode == '000') {
							uni.showToast({
								icon: 'none',
								title: retMessage
							})
							uni.redirectTo({
								url: '/pages/check/index'
							})
						}
					}
				})
				h5FaceVerifyPlugin.destroyH5Activity(null); //调用关闭插件的webView.
			}, result => {
				console.log(result, "自定义回调");
				//uniapp todo 接入方自己的逻辑
			});
		}
	}
	const touchAlarm = async() =>{
		const {
			retCode,
			result
		} = await uni.Request.getTouchAlarmInfo({
			accompliceTouchAlarmId:map.id
		})
		if(retCode=='000'){
		map.longitude =result.firstPositionList[0].positionX
		map.latitude =result.firstPositionList[0].positionY
		map.marker=[{
				id: 0,
				latitude: map.latitude,
				longitude: map.longitude,
				iconPath: iconImg, //显示的图标
				rotate: 0, // 旋转度数
				width: 30, //宽
				height: 30, //高
				//   title:'我在这里',//标注点名
				alpha: 0.5, //透明度
			},{
				id: 1,
				latitude: result.secondPositionList[0].positionY,
				longitude: result.secondPositionList[0].positionX,
				iconPath: iconImg, //显示的图标
				rotate: 0, // 旋转度数
				width: 30, //宽
				height: 30, //高
				//   title:'我在这里',//标注点名
				alpha: 0.5, //透明度
			}]
		console.log(map);
		}
	}
	onLoad((e) => {
		map.id = e.id
		// type 0 其他 1 抽查 2 同案接触
		if (e?.type == '2') {
			touchAlarm()
		} else {
			if (e.type == '1')
				map.type = e.type
			let res
			if (!e.longitude) {
				userStore.getLocalAddress()
				let data = userStore.mapDetail
				res = data.streetNumber.location.split(',')
			} else {
				res = [e.longitude,e.latitude]
			}
			console.log(e,333);
			map.latitude = res[1]
			map.longitude = res[0]
			map.marker = [{
				id: 0,
				latitude: map.latitude,
				longitude: map.longitude,
				iconPath: iconImg, //显示的图标
				rotate: 0, // 旋转度数
				width: 30, //宽
				height: 30, //高
				//   title:'我在这里',//标注点名
				alpha: 0.5, //透明度
			}]
		}
	})
	watch(() => props.position, (newVal) => {
		if (newVal) {
			map.latitude = newVal.latitude
			map.longitude = newVal.longitude
			map.marker = [{
				id: 0,
				latitude: map.latitude,
				longitude: map.longitude,
				iconPath: iconImg, //显示的图标
				rotate: 0, // 旋转度数
				width: 30, //宽
				height: 30, //高
				//   title:'我在这里',//标注点名
				alpha: 0.5, //透明度
			}]
		}
	})
</script>
<style scoped>
	page {
		height: 100%;
	}
</style>