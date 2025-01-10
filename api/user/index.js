export default {
	getNonCustodialOperateVideo: {
		title: '获取非羁押端操作视频',
		url: '/app/basicConfig/getNonCustodialOperateVideo',
		method: 'get'
	},
	getUserPositionFrequency: {
		title: '获取登录用户定位频率',
		url: '/app/nonCustodial/account/getUserPositionFrequency',
		method: 'get'
	},
	getHomePageMessage: {
		title: '获取首页消息弹窗',
		url: '/app/nonCustodial/message/getHomePageMessage',
		method: 'get'
	},
	savePosition: {
		title: '保存定位信息',
		url: '/app/position/savePosition',
		method: 'post'
	},
	savePositionAbnormalAlarm: {
		title: '保存定位异常告警信息',
		url: '/app/alarm/savePositionAbnormalAlarm',
		method: 'post'
	},
	listChargeUserByAccountId: {
		title: '获取管理人员列表',
		url: '/app/nonCustodial/account/listChargeUserByAccountId',
		method: 'get'
	},
	generateCodeToStream: {
		title: '生成二维码文件流',
		url: '/app/user/generateCodeToStream',
		method: 'get'
	},
	listUserTodaySign: {
		title: '当天签到列表',
		url: '/app/sign/listUserTodaySign',
		method: 'get'
	},
	signIn: {
		title: '签到',
		url: '/app/sign/signIn',
		method: 'post'
	},
	listSignPage: {
		title: '签到记录分页列表',
		url: '/app/sign/listSignPage',
		method: 'get'
	},
	getPoliceInfo: {
		title: '获取民警信息',
		url: '/app/user/getPoliceInfo',
		method: 'get'
	},
	saveSignAppeal: {
		title: '发起申诉',
		url: '/app/signAppeal/saveSignAppeal',
		method: 'post'
	},
	listSignAppealPage: {
		title: '签到申诉分页列表',
		url: '/app/signAppeal/listSignAppealPage',
		method: 'get'
	},
	getSignAppealInfo: {
		title: '签到申诉详情',
		url: '/app/signAppeal/getSignAppealInfo',
		method: 'get'
	},
	leaveListPage: {
		title: '获取请假申请分页列表',
		url: '/app/nonCustodial/leaveAuditRecord/listPage',
		method: 'get'
	},
	leaveSubmit: {
		title: '提交请假申请',
		url: '/app/nonCustodial/leaveAuditRecord/submit',
		method: 'post'
	},
	leaveDetail: {
		title: '获取请假申请详情',
		url: '/app/nonCustodial/leaveAuditRecord/getDetail',
		method: 'get'
	},
	callListPage: {
		title: '获取传唤记录分页列表',
		url: '/app/nonCustodial/call/listPage',
		method: 'get'
	},
	callDetail: {
		title: '获取传唤记录详情',
		url: '/app/nonCustodial/call/getDetail',
		method: 'get'
	},
	callHandle: {
		title: '处理传唤',
		url: '/app/nonCustodial/call/handle',
		method: 'post'
	},
	checkListPage: {
		title: '获取抽查记录分页列表',
		url: '/app/nonCustodial/spotCheck/listPage',
		method: 'get'
	},
	checkDetail: {
		title: '获取抽查记录详情',
		url: '/app/nonCustodial/spotCheck/getDetailById',
		method: 'get'
	},
	checkHandle: {
		title: '处理抽查',
		url: '/app/nonCustodial/spotCheck/handle',
		method: 'post'
	},
	caseListPage: {
		title: '获取案例分页列表',
		url: '/app/case/listPage',
		method: 'get'
	},
	caseDetail: {
		title: '获取案例详情',
		url: '/app/case/getDetail',
		method: 'get'
	},
	caseAddReadNum: {
		title: '增加案例阅读量',
		url: '/app/case/addReadNum',
		method: 'post'
	},
	answerListPage: {
		title: '获取学习答题分页列表',
		url: '/app/nonCustodial/answer/listPage',
		method: 'get'
	},
	saveAnswer: {
		title: '保存答题',
		url: '/app/nonCustodial/answer/saveAnswer',
		method: 'post'
	},
	answerDetail: {
		title: '获取学习答题详情（未作答）',
		url: '/app/nonCustodial/answer/getDetail',
		method: 'get'
	},
	getAnswerDetail: {
		title: '获取学习答题详情（已作答）',
		url: '/app/nonCustodial/answer/getAnswerDetail',
		method: 'get'
	},
	lawListPage: {
		title: '获取法律法规分页列表',
		url: '/app/law/listPage',
		method: 'get'
	},
	lawDetail: {
		title: '获取法律法规详情',
		url: '/app/law/getDetail',
		method: 'get'
	},
	lawAddReadNum: {
		title: '增加法律阅读量',
		url: '/app/law/addReadNum',
		method: 'post'
	},
	lawAddReadNum: {
		title: '增加法律阅读量',
		url: '/app/law/addReadNum',
		method: 'post'
	},
	saveAppeal: {
		title: '发起申诉',
		url: '/app/charge/appealRecord/saveAppeal',
		method: 'post'
	},
	taskListPage: {
		title: '获取任务详情',
		url: '/app/nonCustodial/task/listPage',
		method: 'get'
	},
	taskDetail: {
		title: '获取任务详情',
		url: '/app/nonCustodial/task/getDetail',
		method: 'get'
	},
	completeTask: {
		title: '填写完成情况',
		url: '/app/nonCustodial/task/completeTask',
		method: 'post'
	},
	messageListPage: {
		title: '获取消息通知列表',
		url: '/app/nonCustodial/message/listMessage',
		method: 'get'
	},
	listMessageByType: {
		title: '获取消息通知分页列表',
		url: '/app/nonCustodial/message/listMessageByType',
		method: 'get'
	},
}