import {
	defineStore
} from "pinia";
import {
	getAddressByCoordinate
} from '@/utils/tools'
export const useLocalStore = defineStore({
	id: "geeker-local",
	state: () => ({
		longitude: '',
		latitude: '',
		address: '',
		mapDetail: {},
		timer: '',
		interval: '',
	}),
	getters: {},
	actions: {
		getLocalAddress() {
			// 这个函数中的 that.latitude 赋值失败可能有以下几个原因:
			// 1. 在回调函数中使用 let that = this 的方式可能会有作用域问题
			// 2. uni.getLocation 的回调函数中 this 指向已经改变
			// 建议改用箭头函数来保持 this 的指向:
			uni.getLocation({
				type: 'gcj02', 
				geocode: true,
				success: async (res) => {
					this.latitude = res.latitude
					this.longitude = res.longitude
					let data = await getAddressByCoordinate({
						latitude: res.latitude,
						longitude: res.longitude
					})
					this.address = data.formatted_address
					this.mapDetail = data.addressComponent
				},
				fail: () => {
					uni.Request.savePositionAbnormalAlarm()
					uni.showToast({
						title: '获取地址失败，将导致部分功能不可用',
						icon: 'none'
					});
				}
			});
		},
		savePos() {
			let that = this
			this.getLocalAddress()
			setTimeout(async () => {
				const res = await uni.Request.savePosition({
					apiFile: 111,
					address: that.address,
					positionX: that.longitude,
					positionY: that.latitude
				})
				if (res.retCode == '000') {}
			}, 1000)
		},
		//定时保存
		async saveInterval() {
			let flag = false
			const {
				retCode,
				result
			} = await uni.Request.getUserPositionFrequency()
			this.getLocalAddress()
			if (retCode == '000')
				if (result !== this.interval) {
					// 如果频率变了,更新
					this.interval = result
					flag = true
				}
			if (!this.timer || flag) {
				let that =this
				setTimeout(async () => {
					this.savePos()
					this.timer = setInterval(async () => {
						this.savePos()
					}, this.interval* 60*1000)
				},1000)
				
			}
		}
	},
});