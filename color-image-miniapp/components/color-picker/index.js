Component({
  properties: {
    colorSchemes: {
      type: Array,
      value: [],
      observer: 'onSchemesChange'
    },
    selectedIndex: {
      type: Number,
      value: 0
    },
    brightness: { type: Number, value: 0 },
    saturation: { type: Number, value: 0 }
  },

  data: {
    expanded: true
  },

  lifetimes: {
    attached() {
      this._ready = true;
    }
  },

  methods: {
    onSchemesChange(newVal) {
      if (!this._ready) return;
      if (newVal.length > 0 && this.data.selectedIndex >= newVal.length) {
        this.setData({ selectedIndex: 0 });
        this.triggerEvent('select', { index: 0, color: newVal[0] });
      }
    },

    onSelectColor(e) {
      const index = e.currentTarget.dataset.index;
      this.setData({ selectedIndex: index });
      this.triggerEvent('select', { index, color: this.properties.colorSchemes[index] });
    },

    onBrightnessChange(e) {
      this.triggerEvent('adjust', {
        brightness: e.detail.value,
        saturation: this.properties.saturation
      });
    },

    onSaturationChange(e) {
      this.triggerEvent('adjust', {
        brightness: this.properties.brightness,
        saturation: e.detail.value
      });
    },

    onEyedropper() {
      this.triggerEvent('eyedropper');
    },

    onToggleExpand() {
      this.setData({ expanded: !this.data.expanded });
    }
  }
});
