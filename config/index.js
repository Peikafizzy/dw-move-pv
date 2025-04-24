
// 系统信息
export const systemInfo = uni.getSystemInfoSync()

// // 设备信息
// export const deviceInfo = wx.getDeviceInfo()

// // 微信基础信息
// export const wchatInfo = wx.getAppBaseInfo()

console.log('系统信息', systemInfo)
console.log(import.meta.env)
// console.log('设备信息', deviceInfo)
// console.log('微信基础信息', wchatInfo)

// 请求地址
export const baseUrlList = {
  // 开发环境
  // #ifdef H5
  dev: '/ds-service',
  test: '/ds-service',
  // #endif
  // #ifndef H5
  // dev: 'https://olkll1wkwt4x.ngrok.xiaomiqiu123.top/ds-service',//福生
  dev: 'http://192.168.121.15:7999/ds-service',//鸿鑫
  // 测试环境
  // test: 'http://120.79.200.251:7999/ds-service',
  test: 'http://ds.rohest.cn/gateway/ds-service',
  // 预生产环境
  preview: 'https://iotpre.leelen.net',
  // 主线测试
  pre: 'http://1.82.172.10:9000/gateway/ds-service',
  // 生产环境
  pro: 'https://iot.leelen.com',
  // #endif
}
// 环境变量
// const env = import.meta.env.VITE_ENV
// const cacheEnv = env === 'pre' && uni.getStorageSync('env')
// 测试环境通过命令行配置
export const BASE_URL = baseUrlList['test']
export const BASE_FILE_URL = 'http://1.82.172.10:9000/data'
// export const baseENV = env
console.log(`BASE_URL`, BASE_URL)
