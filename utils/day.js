import dayjs from 'dayjs';

// 日期时间格式转换
export const moment = (time, type = 1) => {
	let format
	if (type === 1) format = 'YYYY-MM-DD HH:mm:ss'
	else if (type === 2) format = 'YYYY-MM-DD'
	else if (type === 3) format = 'HH:mm:ss'
	else if (type === 4) format = 'HH:mm'
	else if (type === 5) format = 'YYYY-MM-DD HH'
	else if (type === 6) format = 'MM月DD日'
	else if (type === 7) format = 'YYYY-MM-DD HH:mm'
	else format = type
	const result = dayjs(time).format(format)
	return result !== 'Invalid date' ? result : '--'
}
// 函数用于获取今天的星期几
export const getDayOfWeek = (time) => {
	const dayOfWeek = ['日', '一', '二', '三', '四', '五', '六'];
	let dayIndex = dayjs(time).day()
	return `星期${dayOfWeek[dayIndex]}`;
}
export const getTimestamp = (time, type = 1) => {
	if (type === 1)
		return dayjs(time).startOf('day').valueOf()
}