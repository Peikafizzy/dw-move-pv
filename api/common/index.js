export default {
	register: {
		title: '注册',
		url: '/app/user/register',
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
	// apply: {
	//   title: '申请加入',
	//   url: '/wx/os/user/apply',
	//   method: 'post'
	// },
	// getStaffDetail: {
	//   title: '个人信息',
	//   url: '/wx/os/user/getStaffDetail',
	//   method: 'get'
	// },
	// findCompanyList: {
	//   title: '公司列表',
	//   url: '/wx/os/company/findCompanyList',
	//   method: 'get'
	// },
	// optionCompany: {
	//   title: '切换企业',
	//   url: '/wx/os/company/switchCompany',
	//   method: 'post'
	// },
	// statistic: {
	//   title: '考勤统计',
	//   url: '/wx/os/attendance/statistic',
	//   method: 'post'
	// },
	// findAttendanceList: {
	//   title: '考勤记录',
	//   url: '/wx/os/attendance/findAttendanceList',
	//   method: 'post'
	// },
	// retroactiveApply: {
	//   title: '申请补签',
	//   url: '/wx/os/retroactive/retroactiveApply',
	//   method: 'post'
	// },
	// findRetroactiveDetailById: {
	//   title: '补签详情',
	//   url: '/wx/os/retroactive/findRetroactiveDetailById',
	//   method: 'post'
	// },
	// applyRevokeBuka: {
	//   title: '申请补签-撤回',
	//   url: '/wx/os/retroactive/applyRevoke',
	//   method: 'post'
	// },
	// leaveApply: {
	//   title: '申请请假',
	//   url: '/wx/os/leave/leaveApply',
	//   method: 'post'
	// },
	// applyRevokeLeave: {
	//   title: '申请请假-撤回',
	//   url: '/wx/os/leave/applyRevoke',
	//   method: 'post'
	// },
	// getLeaveCategoryList: {
	//   title: '获取假类',
	//   url: '/wx/os/leave/getLeaveCategoryList',
	//   method: 'post'
	// },
	// findLeaveList: {
	//   title: '请假记录',
	//   url: '/wx/os/leave/findLeaveList',
	//   method: 'post'
	// },
	// findLeaveDetailById: {
	//   title: '请假详情',
	//   url: '/wx/os/leave/findLeaveDetailById',
	//   method: 'post'
	// },
	// findRetroactiveList: {
	//   title: '补卡记录',
	//   url: '/wx/os/retroactive/findRetroactiveList',
	//   method: 'post'
	// },
	// faceCollection: {
	//   title: '人脸采集',
	//   url: '/wx/os/user/faceCollection',
	//   method: 'post'
	// },
	// faceCheck: {
	//   title: '人脸检验',
	//   url: '/wx/os/common/faceCheck',
	//   method: 'post',
	//   timeout: 20000
	//   // header: {
	//   //   'Content-Type': 'multipart/form-data'
	//   // }
	// },
	// getSmsVerifyCode: {
	//   title: '获取短信验证码',
	//   url: '/wx/os/common/getSmsVerifyCode',
	//   method: 'post'
	// }
}