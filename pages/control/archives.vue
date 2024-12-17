<template>
	<view class="flex flex-col items-center">
		<view class="absolute h-[200px] w-full bg-[#00aaff] rounded-b-[24px]">
		</view>
		<view class="my-[30px]">
			<up-avatar :src="defaultImg" :size="60" shape="circle"></up-avatar>
		</view>
		<up-cell-group :border="false">
			<view class="text-[18px] font-bold pt-[20px] px-[10px]">
				基本信息
			</view>
			<up-cell size="large" title="姓名" value="张伟" :border="false"></up-cell>
			<up-cell size="large" title="性别" value="男" :border="false"></up-cell>
			<up-cell size="large" title="身份证号" value="35215442154215235" :border="false"></up-cell>
			<up-cell size="large" title="手机号" value="13445445344" :border="false"></up-cell>
		</up-cell-group>
		<up-cell-group :border="false">
			<view class="text-[18px] font-bold pt-[20px] px-[10px]">
				保证人信息
			</view>
			<up-cell size="large" title="保证人" value="余飞" :border="false"></up-cell>
			<up-cell size="large" title="保证人联系方式" value="13445445344" :border="false"></up-cell>
		</up-cell-group>
		<up-cell-group :border="false">
			<view class="text-[18px] font-bold pt-[20px] px-[10px]">
				取保候审信息
			</view>
			<up-cell size="large" title="决定机关" value="厦门市人民检察院" :border="false"></up-cell>
			<up-cell size="large" title="监管人" value="余飞" :border="false"></up-cell>
			<up-cell size="large" title="取保候审周期" value="2024/11/1-2024/11/30" :border="false"></up-cell>
			<up-cell size="large" title="活动/禁止区域" :border="false">
				<template #value>
					<up-icon name="../../static/icon/local.png" size="24"></up-icon>
				</template>
			</up-cell>
			<up-cell size="large" title="非羁押码" :border="false">
				<template #value>
					<up-icon name="../../static/icon/qrcode.png" size="24"></up-icon>
				</template>
			</up-cell>
		</up-cell-group>
	</view>
</template>
<script setup>
	import defaultImg from '@/static/image/defaultPeople.png'
</script>

<style lang="scss">
	:deep(.u-cell-group__wrapper) {
		background-color: #fff;
		border-radius: 10px;
		width: 90vw;
		margin-bottom: 10px;
		border: 1px solid #eee;
	}
</style>