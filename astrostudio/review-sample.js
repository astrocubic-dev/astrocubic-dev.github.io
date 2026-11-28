// Deterministic synthetic review fixture. Runs locally; nothing is uploaded.
(() => {
  const button = document.getElementById('download-review-fits');
  if (!button) return;
  button.addEventListener('click', () => {
    const width = 480, height = 320, plane = width * height;
    const card = (name, value) => (value == null ? name : name.padEnd(8) +
      '= ' + String(value).padStart(20)).padEnd(80);
    const header = [
      card('SIMPLE', 'T'), card('BITPIX', -32), card('NAXIS', 3),
      card('NAXIS1', width), card('NAXIS2', height), card('NAXIS3', 3),
      card('OBJECT', "'Synthetic review field'"), card('END')
    ].join('').padEnd(2880);
    const buffer = new ArrayBuffer(2880 + Math.ceil(plane * 12 / 2880) * 2880);
    new Uint8Array(buffer).set(new TextEncoder().encode(header));
    const data = new DataView(buffer);
    const sky = new Float32Array(plane);
    let seed = 7141;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 135; i++) {
      const cx = Math.floor(random() * width), cy = Math.floor(random() * height);
      const amplitude = 0.02 + 0.7 * random() ** 3, spread = 0.7 + random() * 1.25;
      for (let y = Math.max(0, cy - 7); y < Math.min(height, cy + 8); y++)
        for (let x = Math.max(0, cx - 7); x < Math.min(width, cx + 8); x++)
          sky[y * width + x] += amplitude * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * spread ** 2));
    }
    for (let channel = 0; channel < 3; channel++) {
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const dx = (x - 244) / 68, dy = (y - 151) / 52;
        const r = Math.hypot(dx, dy), ring = Math.exp(-((r - 0.6) ** 2) / 0.024);
        const gradient = 0.012 + 0.019 * x / width + 0.009 * y / height;
        const glow = (0.035 + channel * 0.021) * ring + 0.022 * Math.exp(-r * r);
        data.setFloat32(2880 + 4 * (channel * plane + i),
          Math.min(1, gradient + sky[i] + glow + random() * 0.004));
      }
    }
    const url = URL.createObjectURL(new Blob([buffer], { type: 'application/fits' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'astrostudio-review-field.fits';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
})();
