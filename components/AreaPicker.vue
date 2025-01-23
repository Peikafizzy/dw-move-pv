<template>
	<view class="flex-1" @click="state.openPicker">
		<up-input v-model="state.address" border="bottom" :placeholder="placeholder" :suffixIcon="suffixIcon" readonly
			style="pointer-events: none"></up-input>
		<up-picker :show="state.areaShow" ref="uPickerRef" :columns="state.areaColumns" :loading="state.loading"
			keyName="label" @cancel="state.areaShow = false" @confirm="state.selectArea"
			@change="state.changeHandler"></up-picker>
	</view>
</template>

<script setup>
	import {
		reactive,
		ref,
		watch
	} from "vue";
	const props = defineProps({
		value: {
			type: Array,
			default: [],
		},
		areaData: {
			type: Array,
			default: [],
		},
		placeholder: {
			type: String,
			default: "请选择居住地",
		},
		suffixIcon: {
			type: String,
			default: "arrow-right",
		},
	});
	const emits = defineEmits(["update:value"]);
	const uPickerRef = ref("");
	const state = reactive({
		areaShow: false,
		loading: false,
		isEdit: false,
		address: "",
		areaColumns: [],
		async openPicker() {
			console.log(props.value);
			if (!state.isEdit) uPickerRef.value.setIndexs([]);
			state.areaShow = true;
			const res = await uni.Request.getDistrict({
				districtCode: 86,
			});
			if (res.retCode == "000") {
				let provinceCode = res.result[0].districtCode;
				if (props.value[0]) provinceCode = props.value[0].districtCode;
				console.log(provinceCode);
				const {
					retCode,
					result
				} = await uni.Request.getSubDistrict({
					districtCode: props.value[0]?.districtCode || res.result[0].districtCode,
				});
				if (retCode == "000") {
					res.result.forEach((item) => {
						item.id = item.districtCode;
						item.label = item.districtName;
					});
					result.forEach((item) => {
						item.id = item.districtCode;
						item.label = item.districtName;
						item.children.forEach((subItem) => {
							subItem.id = subItem.districtCode;
							subItem.label = subItem.districtName;
						});
					});
					state.areaColumns = [res.result, result, result[0].children];
				}
			}
		},
		async changeHandler(e) {
			const {
				columnIndex,
				index,
				value
			} = e;
			console.log(columnIndex);
			if (columnIndex == "0") {
				state.loading = true;
				const {
					retCode,
					result
				} = await uni.Request.getSubDistrict({
					districtCode: value[0].districtCode,
				});
				if (retCode == "000") {
					result.forEach((item) => {
						item.id = item.districtCode;
						item.label = item.districtName;
						if (item.children) {
							item.children.forEach((subItem) => {
								subItem.id = subItem.districtCode;
								subItem.label = subItem.districtName;
							});
						}
					});
					uPickerRef.value.setColumnValues(1, result);
					uPickerRef.value.setColumnValues(2, result[0].children);
					state.loading = false;
				}
			} else if (columnIndex == "1") {
				state.loading = true;
				let {
					retCode,
					result
				} = await uni.Request.getDistrict({
					districtCode: value[1].districtCode,
				});
				if (retCode == "000") {
					if (result && result.length) {
						result.forEach((item) => {
							item.id = item.districtCode;
							item.label = item.districtName;
						});
					}
					uPickerRef.value.setColumnValues(2, result);
					state.loading = false;
				}
			}
		},
		selectArea(e) {
			state.isEdit = true;
			state.address = e.value.reduce((acc, cur) => {
				if (acc) return acc + "/" + cur.districtName;
				else return acc + cur.districtName;
			}, "");
			state.areaShow = false;
			emits("update:value", e.value);
			emits("onSelect", e);
			console.log(e);
		},
	});
	watch(
		() => props.value,
		(newVal) => {
			if (newVal) {
				state.address = newVal.reduce((acc, cur) => {
					if (acc) return acc + "/" + cur.districtName;
					else return acc + cur.districtName;
				}, "");
				console.log(state.address);
			}
		}
	);
</script>

<style></style>