<template>
	<view class="p-[16px] bg-white">
		<Description label="申诉事件" value="2024/11/11 11:11 进入禁止区域" />
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="申诉原因" prop="address" borderBottom required>
				<up-textarea v-model="form.address" placeholder="请输入申诉原因" count maxlength="200"></up-textarea>
			</up-form-item>
			<up-form-item label="图片(仅支持jpg,jpeg,png)" prop="pic" borderBottom >
				<up-upload :fileList="form.fileList" @afterRead="afterRead" @delete="deletePic" name="1" multiple
					:maxCount="3">
				</up-upload>
			</up-form-item>
			<up-form-item label="审批人" prop="genderName" borderBottom required>
				<view class="">
					张三
				</view>
			</up-form-item>
		</up-form>
		<view class="mt-[60px] w-full">
			<up-button type="primary" text="提交" shape="square" @click=""></up-button>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
	import Description from '@/components/Description';
	const form = reactive({
		applyType: '离开限制区域',
		beginTime: null,
		endTime: null,
		name: '',
		genderName: '',
		address: '',
		phone: '',
		admin: '余飞',
		fileList: []
	})
	const rules = ref({
		phone: [{
			type: 'string',
			required: true,
			message: '请输入用户名/手机号',
			trigger: ['blur', 'change'],
		}, ],
		beginTime: [{
			type: 'string',
			required: true,
			message: '请输入用户名/手机号',
			trigger: ['blur', 'change'],
		}, ],
		endTime: [{
			type: 'string',
			required: true,
			message: '请输入用户名/手机号',
			trigger: ['blur', 'change'],
		}, ],
	})
	// 删除图片
	const deletePic = (event) => {
		form.fileList.splice(event.index, 1);
	};
	
	// 新增图片
	const afterRead = async (event) => {
		// 当设置 mutiple 为 true 时, file 为数组格式，否则为对象格式
		let lists = [].concat(event.file);
		let fileListLen = form.fileList.length;
		lists.map((item) => {
			form.fileList.push({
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