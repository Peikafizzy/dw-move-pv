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
  listNonCustodialSignPage: {
  	title: '非羁押人员签到记录分页列表',
  	url: '/app/signAppeal/listNonCustodialSignPage',
  	method: 'GET'
  },
  signAppealApproval: {
  	title: '申诉审批',
  	url: '/app/signAppeal/signAppealApproval',
  	method: 'post'
  },
  leaveListPendingPage: {
  	title: '获取待审批请假申请分页列表',
  	url: '/app/charge/leaveAuditRecord/listPendingPage',
  	method: 'get'
  },
  leaveListRecordPage: {
  	title: '获取已审批请假申请分页列表',
  	url: '/app/charge/leaveAuditRecord/listRecordPage',
  	method: 'get'
  },
  leaveAuditDetail: {
  	title: '获取请假申请详情',
  	url: '/app/charge/leaveAuditRecord/getDetail',
  	method: 'get'
  },
  leaveAuditAppraise: {
  	title: '审批请假申请',
  	url: '/app/charge/leaveAuditRecord/appraise',
  	method: 'post'
  },
  callListPendingPage: {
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
  callAuditDetail: {
  	title: '获取传唤记录详情',
  	url: '/app/charge/call/getDetail',
  	method: 'get'
  },
  callAppraise: {
  	title: '评价传唤',
  	url: '/app/charge/call/appraise',
  	method: 'post'
  },
  listNonCustodialPage: {
  	title: '获取取保候审人员分页列表',
  	url: '/app/charge/spotCheck/listNonCustodialPage',
  	method: 'GET'
  },
  listSpotCheckRecordPage: {
  	title: '获取抽查记录分页列表',
  	url: '/app/charge/spotCheck/listSpotCheckRecordPage',
  	method: 'get'
  },
  spotCheckRecordDetail: {
  	title: '获取抽查记录详情',
  	url: '/app/charge/spotCheck/getDetail',
  	method: 'get'
  },
  startCheck: {
  	title: '开始抽查',
  	url: '/app/charge/spotCheck/startCheck',
  	method: 'post'
  },
  endCheck: {
  	title: '结束抽查',
  	url: '/app/charge/spotCheck/endCheck',
  	method: 'post'
  },
  listExceptionPage: {
  	title: '获取异常报告分页列表',
  	url: '/app/charge/scoreRecord/listExceptionPage',
  	method: 'get'
  },
  insertTask: {
  	title: '发布任务',
  	url: '/app/charge/task/insertTask',
  	method: 'post'
  },
  chargeTaskListPage: {
  	title: '获取任务分页列表',
  	url: '/app/charge/task/listPage',
  	method: 'get'
  },
  chargeTaskDetail: {
  	title: '获取任务详情',
  	url: '/app/charge/task/getDetail',
  	method: 'get'
  },
  appealRecordListPage: {
  	title: '获取申诉记录分页列表',
  	url: '/app/charge/appealRecord/listPage',
  	method: 'get'
  },
  appealRecordDetail: {
  	title: '获取申诉记录详情',
  	url: '/app/charge/appealRecord/getDetail',
  	method: 'get'
  },
  handleAppealRecord: {
  	title: '处理申诉记录',
  	url: '/app/charge/appealRecord/handle',
  	method: 'post'
  },
  scoreRule: {
  	title: '得分规则',
  	url: '/app/scoreRule/getById',
  	method: 'get'
  },
  
}
