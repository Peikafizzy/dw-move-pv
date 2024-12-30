import Request from '@/api'
import {BASE_FILE_URL} from '@/config'
const constData = {
  primaryColor: '#00c8cf',
  // 获取dom信息
  getRect(selector, component) {
    return new Promise(resolve => {
      uni
        .createSelectorQuery()
        .in(component)
        .select(selector)
        .boundingClientRect(rect => {
          if (rect) resolve(rect)
        })
        .exec()
    })
  },
  Request,
  BASE_FILE_URL,
}
for (const key in constData) {
  uni[key] = constData[key]
}
