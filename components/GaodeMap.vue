<template>
	<map id="map" style="width: 100%; height:100%;" :latitude="latitude" :longitude="longitude" :markers="markers"
		scale="16" :show-compass='true' :circles="circles" :controls="controls" show-location>
	</map>

</template>

<script setup>
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import {
		ref
	} from 'vue';
	const markers = ref([])
	const controls = ref([])
	const circles = ref([])
	const longitude = ref([])
	const latitude = ref([])
	const init = () => {
		let arr = [{
			id: 0,
			longitude: longitude.value,
			latitude: latitude.value,
			name: "所在位置"
		}]
		let markers = []
		for (var i = 0; i < arr.length; i++) {
			markers = markers.concat({
				id: arr[i].id,
				latitude: arr[i].latitude, //纬度
				longitude: arr[i].longitude, //经度
				callout: { //自定义标记点上方的气泡窗口 点击有效
					content: arr[i].name, //文本
					color: '#ffaa00', //文字颜色
					fontSize: 18, //文本大小
					borderRadius: 8, //边框圆角
					bgColor: '#00c16f', //背景颜色
					display: 'ALWAYS', //常显
				},
				label: { //标签备注
					content: '',
					bgColor: 'red'
				},
				iconPath: '/static/dingwei.png', //	显示的图标
				width: 50,
				height: 50,
				position: { //控件位置
					left: 0,
					top: 0,
					width: 0,
					height: 0
				}
			})
		}
		markers.value = markers; // markers就是地图选点一样的功能,显示小坐标
		// 地图上显示所在图标结束
		controls.value = [{
			id: 1,
			position: { //控件在地图的位置
				left: 15,
				top: 15,
				width: 10,
				height: 10
			},
			iconPath: '/static/定位.png'
		}]
		circles.value = [{ //在地图上显示圆
				latitude: latitude.value,
				longitude: longitude.value,
				fillColor: "#3BBAFD29", //填充颜色（透明度）
				color: "#3BBAFD", //描边的颜色
				radius: 160, //半径
				strokeWidth: 2 //描边的宽度
			},
			{ //在地图上显示圆
				latitude: 36.647,
				longitude: 114.550,
				fillColor: "#3BBAFD29", //填充颜色
				color: "#3BBAFD", //描边的颜色
				radius: 100, //半径
				strokeWidth: 2 //描边的宽度 
			},
		]
	}
	onLoad(() => {
		init()
	})
</script>

<style>
</style>