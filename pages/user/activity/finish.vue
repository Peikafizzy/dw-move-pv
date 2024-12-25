<template>
	<view class="p-[16px] bg-white">
		<up-form :model="form" :rules="rules" ref="formRef" labelPosition="top" labelWidth="200">
			<up-form-item label="完成情况描述" prop="remark" borderBottom required>
				<up-textarea v-model="form.remark" placeholder="请输入完成情况描述" count maxlength="200"></up-textarea>
			</up-form-item>

			<up-form-item label="附件" prop="pic" borderBottom>
				<Upload :type="0"/>
			</up-form-item>
			<up-form-item label="图片(仅支持jpg,jpeg,png)" prop="pic" borderBottom required>
				<Upload />
			</up-form-item>
			<up-form-item label="位置地点" prop="address" borderBottom>
				<view class="flex-1" @click="form.address=3213">
					<up-input v-model="form.address" border="bottom" readonly placeholder="请选择省市区" suffixIcon="map-fill"
						style="pointer-events: none;"></up-input>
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
	import Upload from '@/components/Upload';
	const form = reactive({
		remark: '',
		address: '',
		admin: '余飞',
		fileList: []
	})
	const rules = ref({
		remark: [{
			type: 'string',
			required: true,
			message: '请输入完成情况描述',
			trigger: ['blur', 'change'],
		}, ],
		address: [{
			type: 'string',
			required: true,
			message: '请选择位置地点',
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