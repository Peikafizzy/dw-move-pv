import {
	defineStore
} from "pinia";
import {
	getAddressByCoordinate
} from '@/utils/tools'
// #ifndef H5
const keepAlive = uni.requireNativePlugin('Ba-KeepAliveSuit')
// #endif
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
			let that = this
			uni.getLocation({
				type: 'gcj02',
				geocode: true,
				success: async (res) => {
					that.latitude = res.latitude
					that.longitude = res.longitude
					let data = await getAddressByCoordinate({
						latitude: res.latitude,
						longitude: res.longitude
					})
					that.address = data.formatted_address
					that.mapDetail = data.addressComponent
					const res1 = await uni.Request.savePosition({
						apiFile: 111,
						address: that.address,
						positionX: that.longitude,
						positionY: that.latitude
					})
					// uni.showToast({
					// 	icon: 'none',
					// 	title: res1.retMessage
					// })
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
			// this.getLocalAddress()

			// 	if (res.retCode == '000') {}
			// }, 1000)
		},
		//定时保存
		async saveInterval() {
			let flag = false
			const {
				retCode,
				result
			} = await uni.Request.getUserPositionFrequency()
			if (retCode == '000')
				if (result !== this.interval) {
					// 如果频率变了,更新
					this.interval = result
					flag = true
				}
			if (!this.timer || flag) {
				let that = this
				this.getLocalAddress()
				keepAlive.onKeep({
						//channelId: "Ba-KeepAlive",
						//channelName: "Ba-KeepAlive",
						title: "定位",
						content: "常驻定位通知",
						// isRogue: true
					},
					(res) => {
						console.log(this.interval);
						this.timer = setInterval(async () => {
							this.getLocalAddress()
						}, this.interval * 60 * 1000)
					});
			}
		}
	},
});