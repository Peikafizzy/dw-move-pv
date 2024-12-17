<template>
	<view class="">
		<up-upload :fileList="fileList" @afterRead="afterRead" @oversize="overSize"  @delete="deletePic" :maxSize="limitSize" :deletable="!disabled" name="1" :multiple="multiple" :maxCount="max">
			<view class="bg-[#eee] w-[80px] h-[80px] flex justify-center items-center" v-if="!disabled">
				<u-icon name="camera" size="36"></u-icon>
			</view>
		</up-upload>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue';
	const props = defineProps({
		// 文件列表
		value: {
			type: Array,
			require: true,
		},
		// 上传文件的类型，0：任意，1：图片
		type: {
			type: Number,
			default: 1,
		},
		// 最多上传的文件数
		max: {
			type: Number,
			default: 1,
		},
		//可接受文件类型 例 .png,.pdf,.jpg
		accept: {
			type: String,
			default: "",
		},
		// 图片大小限制-单位KB
		limitSize: {
			type: Number,
			default: 1024*10,
		},
		// 禁用上传
		disabled: {
			type: Boolean,
			default: false,
		},
		//是否可一次上传多项
		multiple: {
			type: Boolean,
			default: true,
		},
		//不同功能最后一位不同
		pathType: {
			type: Number,
			default: 0,
		},
	})
	const fileList = ref([
		{
			url: 'https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img',
		}
	])
	// 删除图片
	const deletePic = (event) => {
		fileList.value.splice(event.index, 1);
	};
	const overSize =() =>{
		// console.log(123454);
		uni.showToast({
			icon:'none',
			title:'文件不可大于'+props.limitSize/1024+'MB'
		})
	}
	// 新增图片
	const afterRead = async (event) => {
		// 当设置 mutiple 为 true 时, file 为数组格式，否则为对象格式
		let lists = [].concat(event.file);
		let fileListLen = fileList.value.length;
		lists.map((item) => {
			fileList.value.push({
				...item,
				status: 'uploading',
				message: '上传中',
			});
		});
		// for (let i = 0; i < lists.length; i++) {
		// 	const result = await uploadFilePromise(lists[i].url);
		// 	let item = form.fileList[fileListLen];
		// 	form.fileList.splice(fileListLen, 1, {
		// 		...item,
		// 		status: 'success',
		// 		message: '',
		// 		url: result,
		// 	});
		// 	fileListLen++;
		// }
	};
</script>

<style>
</style>