<template>
	<view class="w-full">
		<view class="flex-1" @click="cityPickerRef.show()">
			<up-input v-model="state.address" suffixIcon="arrow-right" :placeholder="placeholder" readonly border="bottom"
				style="pointer-events: none;"></up-input>
		</view>
		<mpvue-city-picker ref="cityPickerRef" :pickerValueDefault="value" showArea
			@onConfirm="state.selectArea" />
	</view>
</template>

<script setup>
import {
	reactive,
	ref,
	watch
} from 'vue';

import mpvueCityPicker from '@/components/mpvue-citypicker/mpvueCityPicker.vue'
const cityPickerRef = ref('')
const emit = defineEmits(['update:value','change'])
const props = defineProps({
	placeholder:{
		type:String,
		default:''
	},
	value:{
		type:Array,
		default:()=>[]
	},
	defaultlabel:{
		type:String,
		default:''
	},
})
const state = reactive({
	address:'',
	defaultlabel:'',
	data:[],
	selectArea(item){
		state.address = item.label
		state.data = [item.provinceCode,item.cityCode,item.areaCode]
		emit('update:value',state.data)
		emit('change',state.address)
	},
})
watch(()=>props.value,(val)=>{
	console.log(val);
	if(val&&val.length&&!state.address)
	state.address = props.defaultlabel
	
},
{ immediate: true })
</script>

<style>
</style>