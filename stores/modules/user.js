import {
	defineStore
} from "pinia";
import piniaPersistConfig from "@/stores/helper/persist";
import {
	getAddressByCoordinate
} from '@/utils/tools'
export const useUserStore = defineStore({
	id: "geeker-user",
	state: () => ({
		token: "",
		longitude: '',
		latitude: '',
		address: '',
		appVersion: '',
		mapDetail: {},
		timer: '',
		interval: '',
		userInfo: {
			nickName: '',
			userPhone: '',
			idNumber: '',
			avatar: '',
			type: '',
			auditName: '',
			auditId: '',
			job: ''
		}
	}),
	getters: {},
	actions: {
		// Set Token
		setToken(token) {
			this.token = token;
		},
		// Set setUserInfo
		setUserInfo(name, value) {
			this.userInfo[name] = value;
		},
		async Logout() {
			if (!this.token) return
			const {
				retCode,
				retMessage
			} = await uni.Request.exit()
			if (retCode == '000' || retCode == '401') {
				this.token = ''
				// uni.showToast({
				// 	icon: 'none',
				// 	title: retMessage
				// })
				uni.reLaunch({
					url: '/pages/login/index'
				})
				return true
			}
			// await Requests.logout({ apiLoading: '退出平台', apiReject: true })
			// // 重置路由
			// Router.resetRouter()
			// // 转回登录页面
			// const router = Router.default
			// const meta = router.currentRoute.value.meta

			// if (meta.confirmBeforeLeave) meta.confirmBeforeLeave = true
			// await router.push('/user/login')
			// // 断开websocket连接
			// resetStore()
			// if (meta.confirmBeforeLeave) delete meta.confirmBeforeLeave
		},
		getLocalAddress() {
			let that = this
			uni.getLocation({
				type: 'gcj02',
				geocode: true, //设置该参数为true可直接获取经纬度及城市信息
				success: async function(res) {
					that.latitude = res.latitude
					that.longitude = res.longitude
					let data = await getAddressByCoordinate({
						latitude: res.latitude,
						longitude: res.longitude
					})
					that.address = data.formatted_address
					that.mapDetail = data.addressComponent
				},
				fail: function() {
					if (that.userInfo.type == '5')
						uni.Request.savePositionAbnormalAlarm()
					uni.showToast({
						title: '获取地址失败，将导致部分功能不可用',
						icon: 'none'
					});
				}
			});
		},
		async savePos() {
			// this.getLocalAddress()
			// const res = await uni.Request.savePosition({
			// 	address: this.address,
			// 	positionX: this.longitude,
			// 	positionY: this.latitude
			// })
			// if (res.retCode == '000') {

			// }
		},
		//定时保存
		async saveInterval() {
			// let flag = false
			// const {
			// 	retCode,
			// 	result
			// } = await uni.Request.getUserPositionFrequency()
			// if (retCode == '000')
			// 	if (result !== this.interval) {
			// 		// 如果频率变了,更新
			// 		this.interval = result
			// 		flag = true
			// 	}
			// if (!this.timer || flag) {
			// 	this.timer = setInterval(async () => {
			// 		this.savePos()
			// 	},  10000)
			// }
		}
	},
	persist: piniaPersistConfig("geeker-user")
});