import Request from '@/api'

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
}
for (const key in constData) {
  uni[key] = constData[key]
}
