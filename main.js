import App from './App'
import pinia from "./stores";
import uviewPlus from '@/uni_modules/uview-plus'
import Request from './api';
import '@/utils/uni'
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
	let token
	if (uni.getStorageSync('geeker-user'))
		token = JSON.parse(uni.getStorageSync('geeker-user')).token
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
	const app = createSSRApp(App).use(pinia).use(uviewPlus)
	app.config.globalProperties.uni = uni
	app.config.globalProperties.Request = Request
	return {
		app
	}
}

// #endif