<template>
	<view class="p-[16px] bg-white">
		<Description label="取保候审人" value="李四" />
		<Description label="传唤时间" value="2024/11/11 11:11" />
		<Description label="评分">
			<template #value>
				<view class="font-normal">
					<up-radio-group 
					    v-model="form.rate"
					    placement="row">
						<up-radio label="+5" name="1"></up-radio>
						<up-radio label="-5" name="0"></up-radio>
					</up-radio-group>
				</view>
			</template>
		</Description>
		<Description label="评分说明">
			<template #value>
				<view class="font-normal">
					<up-textarea v-model="form.explanation" placeholder="请输入评分说明" count maxlength="200"></up-textarea>
				</view>
			</template>
		</Description>
		<view class="pt-[60px]">
			<up-button type="primary" text="评价" shape="square" @click=""></up-button>
		</view>
	</view>
</template>

<script setup>
import { reactive } from 'vue';
import Description from '@/components/Description';
const form = reactive({
	rate:'1',
	explanation:''
})
</script>

<style scoped>
:deep(.u-radio-group--row){
	gap: 50px !important;
}
</style>