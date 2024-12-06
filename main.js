import App from './App'
// 1. 引入你需要的组件
import Vant from 'vant';
import pinia from "./stores";
import uviewPlus from '@/uni_modules/uview-plus'
// 2. 引入组件样式
import 'vant/lib/index.css';
// #ifndef VUE3
import Vue from 'vue'
import './uni.promisify.adaptor'
Vue.config.productionTip = false
App.mpType = 'app'
const app = new Vue({
	...App
})
app.$mount()
// #endif

// #ifdef VUE3
import {
	createSSRApp
} from 'vue'


function checkToken() {
	let token = JSON.parse(uni.getStorageSync('geeker-user')).token
	if (token)
		uni.reLaunch({
			url: '/pages/home/index'
		})
	else
		uni.reLaunch({
			url: '/pages/login/role'
		})
}
checkToken()
export function createApp() {
	const app = createSSRApp(App).use(Vant).use(pinia).use(uviewPlus)
	return {
		app
	}
}

// #endif