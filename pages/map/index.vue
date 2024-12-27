<template>
	<view class="h-full">
		<map style="width: 100%; height: 100%;" :scale="13" :markers="map.marker" :latitude="map.latitude"
			:longitude="map.longitude">
		</map>
	</view>
</template>
<script setup>
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import { getAddressByCoordinate}  from '@/utils/tools'
	import {
		reactive,
		ref
	} from 'vue';
	import iconImg from '@/static/icon/locate.png'
	import {
		useUserStore
	} from '@/stores/modules/user'
	const userStore = useUserStore()
	const map = reactive({
		latitude: '24.48',
		longitude: '118.18',
		address: '',
		marker: []
	})
	onLoad((e) => {
		// uni.getLocation({
		// 	type: 'gcj02',
		// 	geocode: true, //设置该参数为true可直接获取经纬度及城市信息
		// 	success: function(res) {
		// 		map.address = res;
		// 		map.latitude = res.latitude
		// 		map.longitude = res.longitude
		// 		map.marker = [{
		// 			id: 0,
		// 			latitude: res.latitude,
		// 			longitude: res.longitude,
		// 			iconPath: iconImg, //显示的图标
		// 			rotate: 0, // 旋转度数
		// 			width: 30, //宽
		// 			height: 30, //高
		// 			//   title:'我在这里',//标注点名
		// 			alpha: 0.5, //透明度
		// 		}]
		// 	},
		// 	fail: function() {
		// 		uni.showToast({
		// 			title: '获取地址失败，将导致部分功能不可用',
		// 			icon: 'none'
		// 		});
		// 	}
		// });
		
		let res 
		if(!e.longitude){
			userStore.getLocalAddress()
			res = userStore.mapDetail
		}else{
			res = e
		}
		console.log(res);
		map.latitude = res.latitude
		map.longitude = res.longitude
		map.marker = [{
			id: 0,
			latitude: res.latitude,
			longitude: res.longitude,
			iconPath: iconImg, //显示的图标
			rotate: 0, // 旋转度数
			width: 30, //宽
			height: 30, //高
			//   title:'我在这里',//标注点名
			alpha: 0.5, //透明度
		}]
	})
</script>
<style scoped>
	page {
		height: 100%;
	}
</style>