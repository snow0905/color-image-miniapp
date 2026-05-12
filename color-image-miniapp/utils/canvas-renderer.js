/**
 * Canvas 渲染器 — 负责根据参数在 Canvas 上绘制成品图
 * params = {
 *   canvas,           // Canvas 节点对象（2d 类型）
 *   imagePath,        // 用户上传图片路径
 *   imageTransform,   // { scale, offsetX, offsetY }
 *   colorHex,         // 上半纯色 HEX
 *   text,             // 文字内容
 *   textStyle,        // { font, size, color, alignment, template }
 *   splitRatio,       // 分割线位置 0.3-0.7
 *   outputRatio,      // { w, h } 输出比例
 *   canvasWidth,      // 画布实际宽度 px
 *   canvasHeight,     // 画布实际高度 px
 * }
 */

function render(params) {
  const {
    canvas, imagePath, imageTransform, colorHex,
    text, textStyle, splitRatio, outputRatio,
    canvasWidth, canvasHeight
  } = params;

  const ctx = canvas.getContext('2d');
  const splitY = Math.round(canvasHeight * splitRatio);

  // 1. 清空画布
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  // 2. 绘制上半纯色区域
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, canvasWidth, splitY);

  // 3. 绘制分割线装饰
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.fillRect(0, splitY - 1, canvasWidth, 2);

  // 4. 绘制下半图片区域
  if (imagePath) {
    const img = canvas.createImage();
    img.onload = () => {
      const scale = imageTransform ? imageTransform.scale : 1;
      const ox = imageTransform ? imageTransform.offsetX : 0;
      const oy = imageTransform ? imageTransform.offsetY : 0;

      const imgAspect = img.width / img.height;
      const areaWidth = canvasWidth;
      const areaHeight = canvasHeight - splitY;

      let drawW, drawH;
      if (imgAspect > areaWidth / areaHeight) {
        drawH = areaHeight;
        drawW = areaHeight * imgAspect;
      } else {
        drawW = areaWidth;
        drawH = areaWidth / imgAspect;
      }

      drawW *= scale;
      drawH *= scale;

      const dx = (areaWidth - drawW) / 2 + ox;
      const dy = splitY + (areaHeight - drawH) / 2 + oy;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, splitY, canvasWidth, areaHeight);
      ctx.clip();
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();

      // 重绘分割线（确保在图片上方）
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fillRect(0, splitY - 1, canvasWidth, 2);
    };
    img.onerror = () => {
      // 图片加载失败静默处理，纯色区域仍然可见
    };
    img.src = imagePath;
  }

  // 5. 绘制文字（仅在上半纯色区域）
  if (text && text.trim() !== '') {
    drawText(ctx, text, textStyle, canvasWidth, splitY);
  }
}

function drawText(ctx, text, textStyle, maxWidth, maxHeight) {
  const {
    font = 'sans-serif',
    size = 36,
    color = '#FFFFFF',
    alignment = 'center',  // 'center' | 'left' | 'right'
    template = 'center'    // 'top' | 'center' | 'bottom'
  } = textStyle || {};

  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${size}px "${font}"`;
  ctx.textAlign = alignment;
  ctx.textBaseline = 'middle';

  let x;
  switch (alignment) {
    case 'left': x = 24; break;
    case 'right': x = maxWidth - 24; break;
    default: x = maxWidth / 2;
  }

  let y;
  switch (template) {
    case 'top': y = size / 2 + 24; break;
    case 'bottom': y = maxHeight - size / 2 - 24; break;
    default: y = maxHeight / 2;
  }

  const lines = text.split('\n');
  const lineHeight = size * 1.5;
  const totalHeight = lines.length * lineHeight;
  const startY = y - totalHeight / 2 + lineHeight / 2;

  lines.forEach((line, i) => {
    const lineY = startY + i * lineHeight;
    if (lineY > 0 && lineY < maxHeight) {
      ctx.fillText(line, x, lineY);
    }
  });

  ctx.restore();
}

module.exports = { render };
