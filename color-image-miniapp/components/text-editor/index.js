Component({
  properties: {
    text: { type: String, value: '' },
    fontSize: { type: Number, value: 36 },
    fontColor: { type: String, value: '#FFFFFF' },
    fontFamily: { type: String, value: 'sans-serif' }
  },

  data: {
    expanded: true,
    fontIndex: 0,
    fonts: [
      { label: '黑体', value: 'sans-serif' },
      { label: '宋体', value: 'serif' },
      { label: '楷体', value: 'KaiTi, cursive' },
      { label: '系统默认', value: 'system-ui' }
    ],
    colorPalette: ['#FFFFFF', '#333333', '#F2A7B3', '#C9B8D4', '#A8D5BA', '#F5C1A1', '#8ECAE6', '#FFD166']
  },

  methods: {
    onTextInput(e) {
      this.triggerEvent('update', { text: e.detail.value });
    },

    onFontChange(e) {
      this.setData({ fontIndex: e.detail.value });
      const font = this.data.fonts[e.detail.value];
      this.triggerEvent('fontChange', { fontFamily: font.value });
    },

    onFontSizeChange(e) {
      this.triggerEvent('fontSizeChange', { fontSize: e.detail.value });
    },

    onColorSelect(e) {
      this.triggerEvent('colorChange', { fontColor: e.currentTarget.dataset.color });
    },

    onToggleExpand() {
      this.setData({ expanded: !this.data.expanded });
    }
  }
});
