import {
	defineStore
} from "pinia";
// import { DEFAULT_PRIMARY } from "@/config";
import piniaPersistConfig from "@/stores/helper/persist";

export const useGlobalStore = defineStore({
	id: "geeker-global",
	// 修改默认值之后，需清除 localStorage 数据
	state: () => ({
		// 布局模式 (纵向：vertical | 经典：classic | 横向：transverse | 分栏：columns)
		layout: "vertical",
		// 当前tabbar
		selectTab: '0',
		// element 组件大小
		assemblySize: "default",
		// 当前系统语言
		language: null,
		//当前区域名称
		area: null,
		//当前区域id
		areaId: null,
		areaCover: null,
		// 当前页面是否全屏
		maximize: false,
		// 主题颜色
		// primary: DEFAULT_PRIMARY,
		// 侧边栏反转
		asideInverted: false,
		// 头部反转
		headerInverted: false,
		// 折叠菜单
		isCollapse: false,
		// 菜单手风琴
		accordion: true,
		// 页面水印
		watermark: false,
		// 面包屑导航
		breadcrumb: true,
		// 面包屑导航图标
		breadcrumbIcon: true,
		// 标签页
		tabs: true,
		// 标签页图标
		tabsIcon: true,
		// 页脚
		footer: true
	}),
	getters: {},
	actions: {
		// Set GlobalState
		setGlobalState(...args) {
			this.$patch({
				[args[0]]: args[1]
			});
		}
	},
	persist: piniaPersistConfig("geeker-global")
});
const navigateToInterceptor = {
	invoke({
		url
	}) {
		setTimeout(() => {
			const globalStore = useGlobalStore()
			if (url == '/pages/home/index')
				globalStore.selectTab = '0'
			else if (url == '/pages/message/index')
				globalStore.selectTab = '1'
			else if (url == '/pages/control/index')
				globalStore.selectTab = '2'
			else if (url == '/pages/my/index')
				globalStore.selectTab = '3'
			console.log(globalStore);
		}, 200)
	}
}
uni.addInterceptor('reLaunch', navigateToInterceptor)