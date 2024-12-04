<template>
	<view class="">
		<up-sticky>
			<view class="flex gap-10 py-[4px] px-[10px] bg-white">
				<up-datetime-picker hasInput v-model="searchFrom.beginTime" title="开始时间" mode="datetime"
					placeholder="开始时间"></up-datetime-picker>
				<up-datetime-picker hasInput v-model="searchFrom.endTime" title="结束时间" mode="datetime"
					placeholder="结束时间"></up-datetime-picker>
				<!-- <up-input placeholder="开始时间" v-model="searchFrom.beginTime" @click="state.beginTimeShow=true"></up-input> -->
			</view>
		</up-sticky>
		<view class="m-[10px] p-[15px] bg-white rounded-[10px]" v-for="item in 3" :key="item">
			<view class="font-bold mb-[10px]" v-if="userStore.userInfo.type =='1'">
				2024-11-22
			</view>
			<view class="font-bold mb-[10px]" v-if="userStore.userInfo.type =='0'">
				张三的签到记录
			</view>
			<up-steps :current="state.list.length" activeIcon="checkmark-circle-fill" direction="column"
				activeColor="#969799">
				<up-steps-item :title="item.time" v-for="item in state.list" :key="item" iconSize="20">
					<template #desc>
						<view class="flex items-center bg-opacity-50 rounded-[10px] p-[8px]"
							:style="{color: state.colorObj[item.type],background:state.bgcolorObj[item.type]}">
							<view class="">
								<u-icon name="map-fill" :color="state.colorObj[item.type]"></u-icon>
							</view>
							<view class="text-[13px]">
								<view>{{state.statusObj[item.type]}}</view>
								<view>-10分</view>
							</view>
						</view>

					</template>
				</up-steps-item>
			</up-steps>
			<up-collapse :border="false" v-if="userStore.userInfo.type =='0'">
				<up-collapse-item title="其他时间签到记录" icon="clock" :border="false">
					<view class="flex gap-10 my-[5px]" v-for="item in 3" :key="item">
						<u-icon name="map-fill"></u-icon>
						<text>17:00</text>
						<text>陕西省西安市长安区</text>
					</view>
				</up-collapse-item>
			</up-collapse>
		</view>
		<up-tabbar :value="state.selectTab" @change="change" v-if="userStore.userInfo.type =='1'">
			<up-tabbar-item text="统计" icon="home" name="0"></up-tabbar-item>
			<up-tabbar-item text="申诉" icon="email" name="1"></up-tabbar-item>
		</up-tabbar>
		<up-tabbar :value="state.selectTab" @change="change" v-if="userStore.userInfo.type =='0'">
			<up-tabbar-item text="签到记录" icon="home" name="0"></up-tabbar-item>
			<up-tabbar-item text="签到申诉" icon="email" name="1"></up-tabbar-item>
		</up-tabbar>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import {
		useUserStore
	} from '@/stores/modules/user'
	const userStore = useUserStore()
	const searchFrom = reactive({
		beginTime: null,
		endTime: null
	})
	const state = reactive({
		selectTab: '0',
		list: [{
				time: '第一次 08:00:00 ~ 11:00:00',
				type: '0'
			},
			{
				time: '第二次 08:00:00 ~ 11:00:00',
				type: '1'
			},
			{
				time: '第三次 08:00:00 ~ 11:00:00',
				type: '2'
			},
		],
		colorObj: {
			'0': '#f00',
			'1': '#ffaa00',
			'2': '#0055ff'
		},
		bgcolorObj: {
			'0': 'rgb(255,245,244)',
			'1': 'rgb(248,225,198)',
			'2': 'rgb(225,230,254)'
		},
		statusObj: {
			'0': '未签到',
			'1': '位置异常',
			'2': '已签到'
		}
		// beginTimeShow: false,
		// endTimeShow: false
	})
	const change = (e) => {
		state.selectTab = e
	}
</script>

<style lang="scss" scoped>
	:deep(.u-steps-item__content--column) {
		margin-top: 0px !important;
		padding-bottom: 16px !important;
	}
</style>