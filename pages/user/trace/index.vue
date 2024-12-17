<template>
	<view class="">
		<!-- <up-navbar title="我的轨迹" placeholder>
				<template #left>
					<view class="u-nav-slot flex">
						<up-icon name="arrow-left" size="19" @click="back"></up-icon>
					</view>
				</template>
				<template #right>
					<view class="text-[#55aaff]" @click="toRecord">
						申诉记录
					</view>
				</template>
			</up-navbar> -->
		<view class="">
			<map style="width: 100%; height: 50vh;" :scale="13" :markers="map.marker" :latitude="map.latitude"
				:longitude="map.longitude">
			</map>
			<view class="text-center my-[10px]">
				<text class=" font-bold text-[18px]">
					报警记录({{list.length}})
				</text>
				<text class="text-[#55aaff] absolute right-[16px]" @click="toRecord">
					申诉记录
				</text>
			</view>
			<view class="p-[15px]" v-for="item in list" :key="item" @click="toApply">
				<view class="mb-[10px]">
					{{item.time}}
				</view>
				<view class="flex justify-between">
					<view class="flex">
						<u-icon name="map-fill" color="blue"></u-icon>
						<text class="">
							{{item.address}}
						</text>
					</view>
					<view class="text-[#f00] bg-[#FFF5F4] rounded-[4px] p-[2px]">
						{{item.tips}}
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import iconImg from '@/static/icon/locate.png'
	const map = reactive({
		latitude: '24.48',
		longitude: '118.18',
		address: '',
		marker: []
	})
	const list = ref([{
			time: '2024/11/11 08:00:00',
			address: '厦门市集美区',
			tips: '离开限制区域'
		},
		{
			time: '2024/11/11 08:00:00',
			address: '厦门市集美区',
			tips: '离开限制区域'
		},
		{
			time: '2024/11/11 08:00:00',
			address: '厦门市集美区',
			tips: '离开限制区域'
		},
		{
			time: '2024/11/11 08:00:00',
			address: '厦门市集美区',
			tips: '离开限制区域'
		},
	])
	const back = () => {
		uni.navigateBack({
			delta: 1
		})
	}
	const toApply = () => {
		uni.navigateTo({
			url: '/pages/user/trace/apply'
		})
	}
	const toRecord = () => {
		uni.navigateTo({
			url: '/pages/admin/appeal/index'
		})
	}
	onLoad(() => {
		uni.getLocation({
			type: 'gcj02',
			geocode: true, //设置该参数为true可直接获取经纬度及城市信息
			success: function(res) {
				map.address = res;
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
			},
			fail: function() {
				uni.showToast({
					title: '获取地址失败，将导致部分功能不可用',
					icon: 'none'
				});
			}
		});
	})
</script>

<style lang="scss" scoped>
	:deep(.u-steps-item__content--column) {
		margin-top: 0px !important;
		padding-bottom: 16px !important;
	}
</style>