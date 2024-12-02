// 手机号
export const matchMobile = /^1[3456789]\d{9}$/
// 密码 8位字母、数字、字符
export const matchPassword = /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[\W_]).{8}$/
// 纯数字
export const matchNumber = /^\+?[0-9]*$/
// 身份证
export const matchIdNumber = /^[1-9]\d{5}[1-9]\d{3}((0\d)|(1[0-2]))(([0|1|2]\d)|3[0-1])\d{3}([0-9]|X)$/
// 邮箱
export const matchEmail = /^[a-zA-Z0-9_-]+@[a-zA-Z0-9_-]+(\.[a-zA-Z0-9_-]+)+$/
// 数字、字母
export const matchCode = /^[0-9a-zA-Z]+$/i
// 社会信用代码
export const socialCode = /^([0-9A-HJ-NPQRTUWXY]{2}\d{6}[0-9A-HJ-NPQRTUWXY]{10}|[1-9]\d{14})$/
// 固话
export const matchPhone = /^(\d{3,4}-)?(\d{7,20})$/
