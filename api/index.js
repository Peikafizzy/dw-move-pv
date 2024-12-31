import Http from '@/utils/request'
import {
	useUserStore
} from '@/stores/modules/user'
const http = new Http()
const modules = import.meta.glob('./*/*.js', {
	eager: true
})
const apiList = {}
for (const path in modules) {
	const apiObj = modules[path].default
	const a = Object.keys(apiObj).length
	const b = Object.keys(apiList).length
	Object.assign(apiList, apiObj)
	const c = Object.keys(apiList).length
	const urlList = Object.values(apiList).map(item => item.url)
	const setUrlList = new Set(urlList)
	if (c !== a + b) throw `${path}中存在重复的api命名`
	if (urlList.length !== setUrlList.size) throw `${path}中存在重复的api地址`
}
// 请求对象
const Request = {}
for (const key in apiList) {
	Request[key] = async (data = {}) => {
		const {
			apiLoading,
			apiReject,
			apiFile,
			...params
		} = data
		let res = null
		if (apiLoading) {
			uni.showLoading({
				title: typeof apiLoading === 'string' ? apiLoading : '加载中...',
				mask: true
			})
		}
		try {
			res = await http.request({
				...apiList[key],
				data: params
			})
		} catch (err) {
			res = err
		} finally {
			apiLoading && uni.hideLoading()
		}
		if(res.retCode ==='401'){
			const userStore = useUserStore()
			userStore.Logout()
		}
		if (
			(!apiReject ||
				(typeof apiReject === 'number' && res.code !== apiReject)) &&
			res.retCode !== '000' && !apiFile
		) {
			console.log('rr', res, params)
			uni.showToast({
				icon: 'none',
				title: res.retMessage || '服务异常'
			})
		}

		const defaultConfig = http.config()
		const logParams = {
			'[请求参数]': params,
			'[请求配置]': {
				...defaultConfig,
				...apiList[key],
				header: {
					...defaultConfig.header,
					...apiList[key].header
				}
			}
		}
		console[res.retCode === '000' ? 'log' : 'error'](
			`${apiList[key].title}`,
			res,
			logParams
		)
		return res
	}
}

export default Request