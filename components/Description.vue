<template>
	<view class="">
		<view class="text-[#999] my-[16px]">
			<slot name="label">
				{{label}}
			</slot>
		</view>
		<view class="my-[16px] font-bold text-[#333]">
			<slot name="value">
				{{value}}
			</slot>
		</view>
	</view>
</template>

<script setup>
	const props = defineProps({
		label: {
			type: String,
			default: ''
		},
		value: {
			type: String,
			default: ''
		},
	})
</script>

<style>
</style>