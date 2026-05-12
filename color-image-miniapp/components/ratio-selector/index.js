Component({
  properties: {
    selectedRatio: { type: Object, value: { w: 16, h: 9 } }
  },

  data: {
    expanded: false,
    ratios: [
      { label: '16:9 (默认)', w: 16, h: 9 },
      { label: '1:1', w: 1, h: 1 },
      { label: '4:3', w: 4, h: 3 },
      { label: '3:4', w: 3, h: 4 },
      { label: '9:16', w: 9, h: 16 },
      { label: '自定义', w: 0, h: 0 }
    ],
    showCustom: false,
    customW: '',
    customH: ''
  },

  methods: {
    onToggleExpand() {
      this.setData({ expanded: !this.data.expanded });
    },

    onSelectRatio(e) {
      const index = e.currentTarget.dataset.index;
      const ratio = this.data.ratios[index];

      if (ratio.w === 0) {
        this.setData({ showCustom: true });
        return;
      }

      this.setData({ showCustom: false });
      this.triggerEvent('change', { ratio: { w: ratio.w, h: ratio.h } });
    },

    onCustomWInput(e) { this.setData({ customW: e.detail.value }); },
    onCustomHInput(e) { this.setData({ customH: e.detail.value }); },

    onConfirmCustom() {
      const w = parseInt(this.data.customW) || 16;
      const h = parseInt(this.data.customH) || 9;
      this.setData({ showCustom: false });
      this.triggerEvent('change', { ratio: { w, h } });
    }
  }
});
