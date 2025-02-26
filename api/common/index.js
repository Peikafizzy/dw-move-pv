export default {
	register: {
		title: '注册',
		url: '/app/user/register',
		method: 'post'
	},
	login: {
		title: '登录',
		url: '/app/user/login',
		method: 'post'
	},
	forgotPassword: {
		title: '忘记密码',
		url: '/app/user/forgotPassword',
		method: 'post'
	},
	getUserDetail: {
		title: '获取个人信息',
		url: '/app/user/getUserDetail',
		method: 'get'
	},
	updateUser: {
		title: '修改个人信息',
		url: '/app/user/updateUser',
		method: 'post'
	},
	listAccusationPage: {
		title: '获取罪名列表',
		url: '/app/accusation/listAccusationPage',
		method: 'get'
	},
	scoreRuleList: {
		title: '获取得分规则列表',
		url: '/app/scoreRule/list',
		method: 'get'
	},
	getFaceCheckLink: {
		title: '获取非羁押端操作视频',
		url: '/app/user/getFaceCheckLink',
		method: 'post'
	},
	getSmsVerifyCode: {
		title: '获取短信验证码',
		url: '/sys/common/getSmsVerifyCode',
		method: 'post'
	},
	sendSmsCheck: {
		title: '发送短信验证码前置校验',
		url: '/app/user/sendSmsCheck',
		method: 'post'
	},
	getFaceCheckLink: {
		title: '获取人脸链接',
		url: '/app/user/getFaceCheckLink',
		method: 'post'
	},
	queryFacialVerificationResults: {
		title: '查询人脸核身结果',
		url: '/app/user/queryFacialVerificationResults',
		method: 'post'
	},
	checkSmsVerifyCode: {
	  title: '校验验证码是否正确',
	  url: '/app/user/checkSmsVerifyCode',
	  method: 'post'
	},
	getDistrict: {
	  title: '根据地区编码获取地区列表',
	  url: '/sys/common/getDistrict',
	  method: 'get'
	},
	getSubDistrict: {
	  title: '根据省份编码获取市区列表',
	  url: '/sys/common/getSubDistrict',
	  method: 'get'
	},
	getUserAppResource: {
	  title: '获取菜单配置',
	  url: '/app/appResource/getUserAppResource',
	  method: 'get'
	},
	exit: {
	  title: '退出登录',
	  url: '/app/user/exit',
	  method: 'post'
	},
	updateUserPhone: {
	  title: '更改手机号',
	  url: '/app/user/updateUserPhone',
	  method: 'post'
	},
	getAreaAndParentArea: {
	  title: '根据地区编码获取地区及其上级地区信息',
	  url: '/sys/common/getAreaAndParentArea',
	  method: 'get'
	},
	installPackageUpdate: {
	  title: '安装包更新',
	  url: '/app/terminalUpdate/installPackageUpdate',
	  method: 'get'
	},
}