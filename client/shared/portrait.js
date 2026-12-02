const jpegPrefix = 'data:image/jpeg;base64,';
const maxJpegBytes = 1024 * 1024;
const maxSide = 1024;
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];

export const portraitAccept = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
export const initialCrop = { x: 50, y: 50, zoom: 1 };

export function isPortraitJpeg(value) {
  return typeof value === 'string' && value.startsWith(jpegPrefix + '/9j/')
    && value.length <= jpegPrefix.length + Math.ceil(maxJpegBytes / 3) * 4
    && /^[A-Za-z0-9+/]+={0,2}$/.test(value.slice(jpegPrefix.length));
}

export function readPortrait(photo) {
  if (!photo || !isPortraitJpeg(photo.src)) return null;
  const { width, height, crop } = photo;
  if (![width, height].every((side) => Number.isInteger(side) && side >= 1 && side <= maxSide)) return null;
  const { x, y, zoom } = crop ?? {};
  if (![x, y].every((value) => Number.isFinite(value) && value >= 0 && value <= 100)) return null;
  if (!Number.isFinite(zoom) || zoom < 1 || zoom > 3) return null;
  return { src: photo.src, width, height, crop: { x, y, zoom } };
}

export function selectPortrait(response) {
  if (response.avatar === null) return null;
  const photo = readPortrait(response.avatar);
  if (!photo) throw new Error('Ảnh đại diện trả về không hợp lệ.');
  return photo;
}

export function getCropBounds({ width, height, crop }) {
  const side = Math.min(width, height) / crop.zoom;
  return {
    side,
    left: (width - side) * crop.x / 100,
    top: (height - side) * crop.y / 100,
  };
}

async function loadImage(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

function jpegCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, height);
  return { canvas, context };
}

export async function preparePortrait(file) {
  if (file.size > 10 * 1024 * 1024) throw new Error('fileSize');
  if (!/\.(jpe?g|png|webp)$/i.test(file.name) || (file.type && !imageTypes.includes(file.type))) {
    throw new Error('fileType');
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const { canvas, context } = jpegCanvas(width, height);
    context.drawImage(image, 0, 0, width, height);
    const src = canvas.toDataURL('image/jpeg', 0.86);
    if (!isPortraitJpeg(src)) throw new Error('fileRead');
    return { src, width, height, crop: initialCrop };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function renderPortraitCrop(photo) {
  const image = await loadImage(photo.src);
  const { left, top, side } = getCropBounds(photo);
  const size = 480;
  const { canvas, context } = jpegCanvas(size, size);
  context.beginPath();
  context.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  context.clip();
  context.drawImage(image, left, top, side, side, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', 0.9);
}

export function portraitUploadData(photo) {
  const bytes = Uint8Array.from(atob(photo.src.slice(jpegPrefix.length)), (code) => code.charCodeAt(0));
  const data = new FormData();
  data.set('image', new Blob([bytes], { type: 'image/jpeg' }), 'avatar.jpg');
  data.set('crop', JSON.stringify(photo.crop));
  return data;
}
