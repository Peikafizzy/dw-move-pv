import { BASE_URL } from '@/config'
import { useUserStore } from '@/stores/modules/user'
import { useLocalStore } from '@/stores/modules/locate'
class Http {
  config() {
    const userStore = useUserStore()
	const localStore = useLocalStore()
    // 基础配置
    const config = {
      // 超时
      timeout: 10000,
      header: {
        'Content-Type': 'application/json',
        Authorization: userStore.token,
		PositionFrequency:localStore.interval,
		appVersion:userStore.appVersion
        // account: '13045951949',
        // companyId: '7542624237258260480'
      }
    }
    return config
  }

  async request(requestOptions) {
    const userStore = useUserStore()
    // 合并配置
    const config = this.config()
    requestOptions = {
      ...config,
      ...requestOptions,
      header: { ...config.header, ...requestOptions.header }
    }
	
    if (!/^http/.test(requestOptions.url)) {
      requestOptions.url = `${BASE_URL}${requestOptions.url || ''}`
	  console.log(requestOptions.url);
    }
    // 通过sid判断初始化是否成功，如果未成功则拦截所有请求
    let timeout = 0
    // while (
    //   !requestOptions.header.token &&
    //   !requestOptions.tokenFree &&
    //   timeout < requestOptions.timeout
    // ) {
    //   requestOptions.header.token = await new Promise(resolve => {
    //     setTimeout(() => {
    //       resolve(userStore.token)
    //     }, 150)
    //   })
    //   timeout += 150
    // }
    // console.log(requestOptions)
    // if (timeout >= requestOptions.timeout) return { errMsg: '程序初始化失败' }
    // uni请求
    return new Promise(function (resolve, reject) {
      uni.request({
        ...requestOptions,
        success(res) {
          resolve(res.data)
        },
        fail(err) {
          reject(err)
        }
      })
    })
  }
}

export default Http
