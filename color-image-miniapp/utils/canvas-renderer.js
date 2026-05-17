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
 *   canvasWidth,      // 画布实际宽度 px（逻辑像素）
 *   canvasHeight,     // 画布实际高度 px（逻辑像素）
 * }
 *
 * 注意：DPR（device pixel ratio）由调用方处理（pages/editor/index.js），
 * canvas.width/height 已设置为物理像素且 ctx.scale(dpr, dpr) 已调用。
 * canvasWidth/canvasHeight 参数为逻辑像素。
 */

// 图片缓存：避免重复加载同一图片
const imageCache = new Map();

// 渲染序号：每次 render() 递增，用于忽略过期的 onload/onerror 回调
let renderId = 0;

function render(params) {
  const {
    canvas, imagePath, imageTransform, colorHex,
    text, textStyle, splitRatio, outputRatio,
    canvasWidth, canvasHeight
  } = params;

  // --- 画布校验 ---
  if (!canvas) return Promise.reject(new Error('Canvas node is required'));
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Cannot get 2d context from canvas'));

  // --- 参数安全处理 ---
  const clampedRatio = Math.max(0.1, Math.min(0.9, splitRatio));
  const splitY = Math.round(canvasHeight * clampedRatio);
  const validHex = /^#[0-9A-Fa-f]{6}$/.test(colorHex) ? colorHex : '#D4A5B9';

  const currentRenderId = ++renderId;

  // 1. 清空画布
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  // 2. 绘制上半纯色区域
  ctx.fillStyle = validHex;
  ctx.fillRect(0, 0, canvasWidth, splitY);

  // 3. 绘制分割线装饰
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.fillRect(0, splitY - 1, canvasWidth, 2);

  // 4. 绘制下半图片区域 + 文字（原子渲染：图片和文字同时出现）
  if (imagePath) {
    const cached = imageCache.get(imagePath);

    if (cached) {
      // 缓存命中：同步绘制图片和文字
      drawImageAndText(
        ctx, cached.img, cached.width, cached.height, imageTransform,
        canvasWidth, canvasHeight, splitY, text, textStyle
      );
      return Promise.resolve();
    }

    // 缓存未命中：异步加载图片
    return new Promise((resolve) => {
      const img = canvas.createImage();
      img.onload = () => {
        if (currentRenderId !== renderId) return; // 过期渲染，忽略
        imageCache.set(imagePath, { img, width: img.width, height: img.height });
        drawImageAndText(
          ctx, img, img.width, img.height, imageTransform,
          canvasWidth, canvasHeight, splitY, text, textStyle
        );
        resolve();
      };
      img.onerror = () => {
        if (currentRenderId !== renderId) return; // 过期渲染，忽略
        // 图片加载失败，上半纯色 + 分割线已可见，继续绘制文字
        drawTextIfNeeded(ctx, text, textStyle, canvasWidth, splitY);
        resolve();
      };
      img.src = imagePath;
    });
  }

  // 无图片：立即绘制文字
  drawTextIfNeeded(ctx, text, textStyle, canvasWidth, splitY);
  return Promise.resolve();
}

// --- 内部辅助函数 ---

/**
 * 绘制下半区域图片 + 分割线 + 文字（原子操作）
 */
function drawImageAndText(
  ctx, img, imgWidth, imgHeight, imageTransform,
  canvasWidth, canvasHeight, splitY, text, textStyle
) {
  const scale = imageTransform ? imageTransform.scale : 1;
  const ox = imageTransform ? imageTransform.offsetX : 0;
  const oy = imageTransform ? imageTransform.offsetY : 0;

  const imgAspect = imgWidth / imgHeight;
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

  // 绘制文字（与图片在同一帧出现，避免文字闪现）
  drawTextIfNeeded(ctx, text, textStyle, canvasWidth, splitY);
}

/**
 * 仅在文字非空时绘制
 */
function drawTextIfNeeded(ctx, text, textStyle, maxWidth, maxHeight) {
  if (text && text.trim() !== '') {
    drawText(ctx, text, textStyle, maxWidth, maxHeight);
  }
}

/**
 * 在上半纯色区域绘制文字
 */
function drawText(ctx, text, textStyle, maxWidth, maxHeight) {
  const {
    font = 'sans-serif',
    size = 36,
    color = '#FFFFFF',
    alignment = 'center',  // 'center' | 'left' | 'right'
    template = 'center',   // 'top' | 'center' | 'bottom'
    x: textX,              // 自由拖动坐标（覆盖 template/alignment）
    y: textY
  } = textStyle || {};

  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${size}px "${font}"`;

  let x, y;
  if (textX != null && textY != null) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    x = textX;
    y = textY;
  } else {
    ctx.textAlign = alignment;
    ctx.textBaseline = 'middle';
    switch (alignment) {
      case 'left': x = 24; break;
      case 'right': x = maxWidth - 24; break;
      default: x = maxWidth / 2;
    }
    switch (template) {
      case 'top': y = size / 2 + 24; break;
      case 'bottom': y = maxHeight - size / 2 - 24; break;
      default: y = maxHeight / 2;
    }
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

/**
 * 获取缓存的图片尺寸（仅当图片已加载并缓存后可用）
 * @param {string} imagePath
 * @returns {{ width: number, height: number } | null}
 */
function getImageSize(imagePath) {
  const cached = imageCache.get(imagePath);
  if (cached) return { width: cached.width, height: cached.height };
  return null;
}

/**
 * 根据当前变换参数，计算下半区域可见部分在原图中的源坐标矩形
 * @param {object} params - { imagePath, imageTransform, canvasWidth, canvasHeight, splitRatio }
 * @returns {{ x: number, y: number, w: number, h: number } | null}
 */
function getVisibleSourceRect(params) {
  const { imagePath, imageTransform, canvasWidth, canvasHeight, splitRatio } = params;
  const size = getImageSize(imagePath);
  if (!size) return null;

  const { width: imgWidth, height: imgHeight } = size;
  const scale = imageTransform ? (imageTransform.scale || 1) : 1;
  const ox = imageTransform ? (imageTransform.offsetX || 0) : 0;
  const oy = imageTransform ? (imageTransform.offsetY || 0) : 0;

  const clampedRatio = Math.max(0.1, Math.min(0.9, splitRatio));
  const splitY = Math.round(canvasHeight * clampedRatio);
  const areaWidth = canvasWidth;
  const areaHeight = canvasHeight - splitY;

  const imgAspect = imgWidth / imgHeight;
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

  // 可见区域与绘制矩形的交集（canvas 坐标系）
  const visLeft = Math.max(0, dx);
  const visTop = Math.max(splitY, dy);
  const visRight = Math.min(canvasWidth, dx + drawW);
  const visBottom = Math.min(canvasHeight, dy + drawH);

  if (visRight <= visLeft || visBottom <= visTop) return null;

  // 映射回原图坐标
  const srcX = Math.max(0, Math.floor((visLeft - dx) / drawW * imgWidth));
  const srcY = Math.max(0, Math.floor((visTop - dy) / drawH * imgHeight));
  const srcW = Math.min(imgWidth - srcX, Math.max(1, Math.ceil((visRight - visLeft) / drawW * imgWidth)));
  const srcH = Math.min(imgHeight - srcY, Math.max(1, Math.ceil((visBottom - visTop) / drawH * imgHeight)));

  return { x: srcX, y: srcY, w: srcW, h: srcH };
}

module.exports = { render, getImageSize, getVisibleSourceRect };
