export default {
 getNonCustodialOperateVideo: {
 	title: '获取非羁押端操作视频',
 	url: '/app/basicConfig/getNonCustodialOperateVideo',
 	method: 'get'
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
 addReadNum: {
 	title: '增加案例阅读量',
 	url: '/app/case/addReadNum',
 	method: 'get'
 },
 
}
