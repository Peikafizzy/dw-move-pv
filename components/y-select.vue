<template>
  <view class="">
    <view class="" @click="show = true">
      <up-input
        v-model="name"
        :placeholder="placeholder"
        type="text"
        :disabled-color="disabledColor"
        :disabled="true"
		style="pointer-events: none;"
		border="bottom"
        clearabled>
        <template #suffix>
          <template v-if="clearable">
            <u-icon
              v-if="name"
              name="close-circle-fill"
              @click.prevent="onClear" />
            <u-icon v-else name="arrow-down" />
          </template>
          <template v-else>
            <u-icon name="arrow-right" />
          </template>
        </template>
      </up-input>
    </view>

    <up-picker
      :show="show"
      :columns="columns"
      :keyName="keyName"
      @confirm="onConfirm"
      @cancel="show = false"></up-picker>
  </view>
</template>

<script>
export default {
  props: {
    placeholder: {
      type: String,
    },
    keyName: {
      type: String,
      default: 'label',
    },
    keyId: {
      type: String,
      default: 'id',
    },
    value: {
      type: [String, Number],
      default: '',
    },
    disabledColor: {
      type: String,
      default: '#f3f3f3',
    },
    columns: {
      type: Array,
      default: () => [],
    },
    clearable: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      show: false,
      name: '',
    };
  },
  watch: {
    value: {
      handler(newVal) {
        if (newVal||newVal===0){
          this.name = this.columns[0].find(
            (item) => item[this.keyId] === newVal
          )[this.keyName];
		  console.log(this.name);
		  this.$forceUpdate()
		}
        else {
          this.name = '';
        }
      },
      immediate: true,
    },
  },
  methods: {
    onConfirm(e) {
      this.name = e.value[0][this.keyName];
		this.$forceUpdate()
      this.show = false;
      this.$emit('update:value', e.value[0][this.keyId]);
      this.$emit('onConfirm', e.value);
    },
    onClear() {
      this.name = '';
      setTimeout(() => {
        this.show = false;
      }, 0);
      this.$emit('update:value', '');
      this.$emit('onConfirm', '');
    },
  },
};
</script>

<style></style>
