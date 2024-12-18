import Http from '@/utils/request'

const http = new Http()
const modules = import.meta.glob('./*/*.js', {
  eager: true
})
console.log(modules);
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
	console.log(Request);
  Request[key] = async (data = {}) => {
    const { apiLoading, apiReject, ...params } = data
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

    if (
      (!apiReject ||
        (typeof apiReject === 'number' && res.code !== apiReject)) &&
      res.reretCode !== '000' 
    ) {
      console.log('rr', res)
      uni.showToast({
        icon: 'none',
        title: res.retMessage
      })
    }

    const defaultConfig = http.config()
    console.log(params)
    const logParams = {
      '[请求参数]': params,
      '[请求配置]': {
        ...defaultConfig,
        ...apiList[key],
        header: { ...defaultConfig.header, ...apiList[key].header }
      }
    }
    console[res.result === '1' ? 'log' : 'error'](
      `${apiList[key].title}`,
      res,
      logParams
    )
    console.log(res)
    return res
  }
}

export default Request
