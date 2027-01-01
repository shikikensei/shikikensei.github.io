/** canvasを使った画像の縮小と符号化。compress.js に渡す。 */

const makeCanvas = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
};
const release = (canvas) => {
  // iOSはcanvasの合計の画素数に上限がある。使い終わったcanvasの領域をすぐに返す。
  canvas.width = 0;
  canvas.height = 0;
};

async function load(source) {
  if (source.jpeg) {
    const bitmap = await createImageBitmap(new Blob([source.jpeg], { type: 'image/jpeg' }));
    return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  }
  const canvas = makeCanvas(source.width, source.height);
  canvas.getContext('2d').putImageData(new ImageData(source.rgba, source.width, source.height), 0, 0);
  return { image: canvas, width: source.width, height: source.height, close: () => release(canvas) };
}

function draw(image, width, height) {
  const canvas = makeCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvasを作れない');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, width, height);
  return canvas;
}

/**
 * 画像を指定の大きさに縮める。1回の縮小を半分までにして、細い線が消えたり縞が出たりするのを防ぐ。
 * @param {{ jpeg: Uint8Array } | { rgba: Uint8ClampedArray, width: number, height: number }} source
 */
export async function render(source, width, height) {
  let current = await load(source);
  while (current.width > width * 2 && current.height > height * 2) {
    const half = { width: Math.ceil(current.width / 2), height: Math.ceil(current.height / 2) };
    const canvas = draw(current.image, half.width, half.height);
    current.close();
    current = { image: canvas, ...half, close: () => release(canvas) };
  }
  const canvas = draw(current.image, width, height);
  current.close();
  return {
    jpeg: (quality) =>
      new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => (blob ? blob.arrayBuffer().then((buffer) => resolve(new Uint8Array(buffer)), reject) : reject(new Error('JPEGを作れない'))),
          'image/jpeg',
          quality,
        );
      }),
    gray: () => {
      const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
      const out = new Uint8Array(width * height);
      for (let i = 0; i < out.length; i++) out[i] = data[i * 4];
      return out;
    },
    close: () => release(canvas),
  };
}
