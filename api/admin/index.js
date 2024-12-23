export default {
  getChargeOperateVideo: {
  	title: '获取非羁押端操作视频',
  	url: '/app/basicConfig/getChargeOperateVideo',
  	method: 'get'
  },
  listByChargeUserId: {
  	title: '获取关联非羁押人员列表',
  	url: '/app/nonCustodial/account/listByChargeUserId',
  	method: 'get'
  },
  listPendingPage: {
  	title: '获取待处理的传唤记录分页列表',
  	url: '/app/charge/call/listPendingPage',
  	method: 'get'
  },
  listCallRecordPage: {
  	title: '获取传唤记录分页列表',
  	url: '/app/charge/call/listCallRecordPage',
  	method: 'get'
  },
  createCall: {
  	title: '发起传唤',
  	url: '/app/charge/call/createCall',
  	method: 'post'
  },
  listNonCustodialPage: {
  	title: '获取取保候审人员分页列表',
  	url: '/app/charge/spotCheck/listNonCustodialPage',
  	method: 'GET'
  },
}
