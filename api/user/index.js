export default {
 getNonCustodialOperateVideo: {
 	title: '获取非羁押端操作视频',
 	url: '/app/basicConfig/getNonCustodialOperateVideo',
 	method: 'get'
 },
 listChargeUserByAccountId: {
 	title: '获取管理人员列表',
 	url: '/app/noncustodial/account/listChargeUserByAccountId',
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
}
