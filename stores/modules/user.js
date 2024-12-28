import {
	defineStore
} from "pinia";
import piniaPersistConfig from "@/stores/helper/persist";

export const useUserStore = defineStore({
	id: "geeker-user",
	state: () => ({
		token: "",
		longitude: '',
		latitude: '',
		mapDetail: {},
		userInfo: {
			nickName: '',
			userPhone: '',
			idNumber: '',
			avatar: '',
			type: '',
			auditName: '',
			auditId: ''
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
			if (retCode == '000') {
				this.token = ''
				uni.showToast({
					icon: 'none',
					title: retMessage
				})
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
				success: function(res) {
					that.mapDetail = res
					that.latitude = res.latitude
					that.longitude = res.longitude
				},
				fail: function() {
					uni.showToast({
						title: '获取地址失败，将导致部分功能不可用',
						icon: 'none'
					});
				}
			});
		}
	},
	persist: piniaPersistConfig("geeker-user")
});