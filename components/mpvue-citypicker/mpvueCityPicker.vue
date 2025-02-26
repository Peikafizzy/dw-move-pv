<template>
  <div class="mpvue-picker">
    <div :class="{'pickerMask':showPicker}" catchtouchmove="true" @click="maskClick" />
    <div class="mpvue-picker-content " :class="{'mpvue-picker-view-show':showPicker}">
      <div class="mpvue-picker__hd" catchtouchmove="true">
        <div class="mpvue-picker__action" @click="pickerCancel">取消</div>
        <div class="mpvue-picker__action" :style="{color:themeColor}" @click="pickerConfirm">确定</div>
      </div>
      <picker-view
        indicator-style="height: 40px;"
        class="mpvue-picker-view"
        :value="pickerValue"
        @change="pickerChange"
      >
          <picker-view-column>
            <div v-for="(item,index) in provinceDataList" :key="index" class="picker-item">
              {{ item.label }}
            </div>
          </picker-view-column>
          <picker-view-column v-if="showCity">
            <div v-for="(item,index) in cityDataList" :key="index" class="picker-item">{{ item.label }}</div>
          </picker-view-column>
          <picker-view-column v-if="showArea">
            <div v-for="(item,index) in areaDataList" :key="index" class="picker-item">{{ item.label }}</div>
          </picker-view-column>
      </picker-view>
    </div>
  </div>
</template>
<script>
import provinceData from './city-data/province.js'
import cityData from './city-data/city.js'
import areaData from './city-data/area.js'
export default {
  props: {
    /* 默认值 */
    pickerValueDefault: {
      type: Array,
      default() {
        return [110000,110100,110101]
      }
    },
    /* 主题色 */
    themeColor: String,
    /* 是否显示控件 */
    showPicker: false,
    showCity: {
      type: Boolean,
      default() {
        return true
      }
    },
    showArea: {
      type: Boolean,
      default() {
        return false
      }
    }
  },
  data() {
    return {
      pickerValue: [110000,110100,110101],
      provinceDataList: [],
      cityDataList: [],
	   areaDataList: [],
      /* 是否显示控件 */
      showPicker: false
    }
  },
  watch: {
    pickerValueDefault() {
      this.init()
    }
  },
  created() {
    this.init()
  },
  methods: {
    init() {
      this.handPickValueDefault() // 对 pickerValueDefault 做兼容处理
      this.provinceDataList = provinceData
	  console.log(this.pickerValueDefault);
	  let provinceIndex = provinceData.findIndex(item=>item.value==this.pickerValueDefault[0])
	  let cityIndex = cityData[provinceIndex].findIndex(item=>item.value==this.pickerValueDefault[1])
	  let areaIndex = areaData[provinceIndex][cityIndex].findIndex(item=>item.value==this.pickerValueDefault[2])
      this.cityDataList = cityData[provinceIndex]
	  this.areaDataList = areaData[provinceIndex][cityIndex]
      this.pickerValue = [provinceIndex,cityIndex,areaIndex]
    },
    show() {
      setTimeout(() => {
        this.showPicker = true
      }, 0)
    },
    maskClick() {
      this.pickerCancel()
    },
    pickerCancel() {
      this.showPicker = false
      this._$emit('onCancel')
    },
    pickerConfirm(e) {
      this.showPicker = false
      this._$emit('onConfirm')
    },
    showPickerView() {
      this.showPicker = true
    },
    handPickValueDefault() {
  //     if (!this.pickerValueDefault.length) {
		//   console.log(23455);
  //       this.pickerValueDefault = [
		// 	110000,110100,110101
		// ]
  //     }
    },
    pickerChange(e) {
      let changePickerValue = e.detail.value
      if (this.pickerValue[0] !== changePickerValue[0]) {
        // 第一级发生滚动
        this.cityDataList = cityData[changePickerValue[0]]
		 this.areaDataList = areaData[changePickerValue[0]][0]
        changePickerValue[1] = 0
        changePickerValue[2] = 0
      } else if (this.pickerValue[1] !== changePickerValue[1]) {
		  this.areaDataList =
		    areaData[changePickerValue[0]][changePickerValue[1]]
        changePickerValue[2] = 0
      }
      this.pickerValue = changePickerValue
      this._$emit('onChange')
    },
    _$emit(emitName) {
      let pickObj = {
        label: this._getLabel(),
        value: this.pickerValue,
        cityCode: this._getCityCode(),
        provinceCode: this._getProvinceCode(),
		 areaCode: this._getAreaCode()
      }
      this.$emit(emitName, pickObj)
    },
    _getLabel() {
      let pcikerLabel =
					this.provinceDataList[this.pickerValue[0]].label +
					'-' +
					this.cityDataList[this.pickerValue[1]].label					+
					      '-' +
					      this.areaDataList[this.pickerValue[2]].label
      return pcikerLabel
    },
    _getCityCode() {
      return this.cityDataList[this.pickerValue[1]].value + '00'
    },
    _getProvinceCode() { 
      return this.provinceDataList[this.pickerValue[0]].value + '0000'
    },
    _getAreaCode() {
      return this.areaDataList[this.pickerValue[2]].value 
    }
  }
}
</script>
<style>
	.pickerMask {
		position: fixed;
		z-index: 1000;
		top: 0;
		right: 0;
		left: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.6);
	}
	.mpvue-picker-content {
		position: fixed;
		bottom: 0;
		left: 0;
		width: 100%;
		transition: all 0.3s ease;
		transform: translateY(100%);
		z-index: 30000;
	}
	.mpvue-picker-view-show {
		transform: translateY(0);
	}
	.mpvue-picker__hd {
		display: flex;
		padding: 9px 15px;
		background-color: #fff;
		position: relative;
		text-align: center;
		font-size: 17px;
	}
	.mpvue-picker__hd:after {
		content: ' ';
		position: absolute;
		left: 0;
		bottom: 0;
		right: 0;
		height: 1px;
		border-bottom: 1px solid #e5e5e5;
		color: #e5e5e5;
		transform-origin: 0 100%;
		transform: scaleY(0.5);
	}
	.mpvue-picker__action {
		display: block;
		flex: 1;
		color: #1aad19;
	}
	.mpvue-picker__action:first-child {
		text-align: left;
		color: #888;
	}
	.mpvue-picker__action:last-child {
		text-align: right;
	}
	.picker-item {
		text-align: center;
		line-height: 40px;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 16px;
	}
	.mpvue-picker-view {
		position: relative;
		bottom: 0; 
		left: 0;
		width: 100%;
		height: 238px;
		background-color: rgba(255, 255, 255, 1);
	}
</style>
