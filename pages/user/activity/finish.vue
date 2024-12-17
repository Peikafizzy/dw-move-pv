<template>
	<view class="p-[16px] bg-white">
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="完成情况描述" prop="address" borderBottom required>
				<up-textarea v-model="form.address" placeholder="请输入完成情况描述" count maxlength="200"></up-textarea>
			</up-form-item>

			<up-form-item label="附件" prop="pic" borderBottom>
				<up-upload :fileList="form.fileList" @afterRead="afterRead" @delete="deletePic" name="1" multiple
					:maxCount="3" accept="file">
					<view class="flex">
						<up-button icon="folder" text="选择文件上传" type="primary" size="small"></up-button>
					</view>
				</up-upload>
			</up-form-item>
			<up-form-item label="图片(仅支持jpg,jpeg,png)" prop="pic" borderBottom required>
				<up-upload :fileList="form.fileList" @afterRead="afterRead" @delete="deletePic" name="1" multiple
					:maxCount="3">
				</up-upload>
			</up-form-item>
			<up-form-item label="位置地点" prop="genderName" borderBottom >
				<view class="flex-1" @click="form.genderName=3213">
					<up-input v-model="form.genderName" border="bottom" readonly placeholder="请选择省市区"
						suffixIcon="map-fill" style="pointer-events: none;"></up-input>
				</view>
			</up-form-item>
		</up-form>
		<view class="mt-[60px] w-full">
			<up-button type="primary" text="发送" shape="square" @click=""></up-button>
		</view>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref
	} from 'vue';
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

<style lang="scss" scoped>
	:deep(.u-datetime-picker) {
		.u-border {
			border-style: unset;
			border-radius: 0px;
			border-bottom-style: solid;
		}
	}
</style>