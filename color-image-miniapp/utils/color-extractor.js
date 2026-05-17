/**
 * 主色调提取 — Canvas 像素采样 + K-means 聚类
 */

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join('');
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return '#' + f(0) + f(8) + f(4);
}

function adjustColor(hsl, brightnessDelta = 0, saturationDelta = 0) {
  const newS = Math.round(Math.max(0, Math.min(100, hsl.s + saturationDelta)));
  const newL = Math.round(Math.max(0, Math.min(100, hsl.l + brightnessDelta)));
  return {
    h: hsl.h,
    s: newS,
    l: newL,
    hex: hslToHex(hsl.h, newS, newL)
  };
}

function kmeans(pixels, k = 5, maxIter = 10) {
  const sampleSize = Math.min(pixels.length, 5000);
  const sampled = [];
  const step = Math.floor(pixels.length / sampleSize) || 1;
  for (let i = 0; i < pixels.length; i += step) {
    sampled.push(pixels[i]);
    if (sampled.length >= sampleSize) break;
  }

  if (sampled.length === 0) return [];
  k = Math.min(k, sampled.length);

  let centroids = sampled.slice(0, k).map(p => [...p]);

  let clusters = [];
  for (let iter = 0; iter < maxIter; iter++) {
    clusters = Array.from({ length: k }, () => []);
    for (const pixel of sampled) {
      let minDist = Infinity, minIdx = 0;
      for (let i = 0; i < k; i++) {
        const dr = pixel[0] - centroids[i][0];
        const dg = pixel[1] - centroids[i][1];
        const db = pixel[2] - centroids[i][2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < minDist) { minDist = dist; minIdx = i; }
      }
      clusters[minIdx].push(pixel);
    }

    let changed = false;
    for (let i = 0; i < k; i++) {
      if (clusters[i].length === 0) continue;
      const avg = clusters[i].reduce(
        (acc, p) => { acc[0] += p[0]; acc[1] += p[1]; acc[2] += p[2]; return acc; },
        [0, 0, 0]
      );
      const newCentroid = [
        Math.round(avg[0] / clusters[i].length),
        Math.round(avg[1] / clusters[i].length),
        Math.round(avg[2] / clusters[i].length)
      ];
      if (newCentroid[0] !== centroids[i][0] ||
          newCentroid[1] !== centroids[i][1] ||
          newCentroid[2] !== centroids[i][2]) {
        changed = true;
      }
      centroids[i] = newCentroid;
    }
    if (!changed) break;
  }

  const results = centroids.map((c, i) => ({
    hex: rgbToHex(c[0], c[1], c[2]),
    hsl: rgbToHsl(c[0], c[1], c[2]),
    count: clusters[i] ? clusters[i].length : 0
  }));

  results.sort((a, b) => b.count - a.count || b.hsl.s - a.hsl.s);
  return results;
}

function extractColors(imagePath, k = 5) {
  return new Promise((resolve, reject) => {
    wx.getImageInfo({
      src: imagePath,
      success: (imgInfo) => {
        const canvas = wx.createOffscreenCanvas({ type: '2d', width: 100, height: 100 });
        const ctx = canvas.getContext('2d');
        const img = canvas.createImage();

        img.onload = () => {
          const scale = Math.min(100 / img.width, 100 / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          const dx = (100 - dw) / 2;
          const dy = (100 - dh) / 2;
          ctx.drawImage(img, dx, dy, dw, dh);

          const imageData = ctx.getImageData(0, 0, 100, 100);
          const pixels = [];
          for (let i = 0; i < imageData.data.length; i += 4) {
            pixels.push([imageData.data[i], imageData.data[i + 1], imageData.data[i + 2]]);
          }

          const colors = kmeans(pixels, k);
          resolve(colors);
        };

        img.onerror = () => reject(new Error('图片加载失败'));
        img.src = imagePath;
      },
      fail: (err) => reject(err)
    });
  });
}

/**
 * 从图片指定区域提取主色调
 * @param {string} imagePath - 图片路径
 * @param {object} sourceRect - { x, y, w, h } 原图像素坐标
 * @param {number} k - 聚类数
 * @returns {Promise<Array<{hex: string, hsl: {h: number, s: number, l: number}, count: number}>>}
 */
function extractColorsFromRegion(imagePath, sourceRect, k = 5) {
  return new Promise((resolve, reject) => {
    if (!sourceRect || sourceRect.w <= 0 || sourceRect.h <= 0) {
      return resolve([]);
    }

    const sampleSize = 100;
    const sampleW = Math.min(sampleSize, sourceRect.w);
    const sampleH = Math.min(sampleSize, sourceRect.h);

    const canvas = wx.createOffscreenCanvas({ type: '2d', width: sampleW, height: sampleH });
    const ctx = canvas.getContext('2d');
    const img = canvas.createImage();

    img.onload = () => {
      ctx.drawImage(
        img,
        sourceRect.x, sourceRect.y, sourceRect.w, sourceRect.h,
        0, 0, sampleW, sampleH
      );

      const imageData = ctx.getImageData(0, 0, sampleW, sampleH);
      const pixels = [];
      for (let i = 0; i < imageData.data.length; i += 4) {
        pixels.push([imageData.data[i], imageData.data[i + 1], imageData.data[i + 2]]);
      }

      if (pixels.length === 0) return resolve([]);
      const colors = kmeans(pixels, k);
      resolve(colors);
    };

    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = imagePath;
  });
}

/**
 * 从单个 HEX 颜色生成 5 色配色方案（基于色彩调和规则）
 * @param {string} hex - 基准颜色 #RRGGBB
 * @returns {Array<{hex: string, hsl: {h: number, s: number, l: number}}>}
 */
function generateSchemesFromColor(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const baseHsl = rgbToHsl(r, g, b);
  const { h, s, l } = baseHsl;

  const schemes = [
    { hex, hsl: { ...baseHsl } },
    { hex: hslToHex((h + 30) % 360, s, Math.min(100, l + 10)), hsl: { h: (h + 30) % 360, s, l: Math.min(100, l + 10) } },
    { hex: hslToHex((h + 180) % 360, s, l), hsl: { h: (h + 180) % 360, s, l } },
    { hex: hslToHex(h, Math.min(100, s + 20), Math.max(0, l - 10)), hsl: { h, s: Math.min(100, s + 20), l: Math.max(0, l - 10) } },
    { hex: hslToHex(h, Math.max(0, s - 15), Math.min(100, l + 15)), hsl: { h, s: Math.max(0, s - 15), l: Math.min(100, l + 15) } }
  ];

  schemes.sort((a, b) => b.hsl.s - a.hsl.s);
  return schemes;
}

module.exports = { extractColors, extractColorsFromRegion, adjustColor, generateSchemesFromColor, rgbToHex };
