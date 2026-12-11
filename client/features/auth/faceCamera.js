const modelsUrl = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@8609b25a15f417398a4d2b95dc91985cd1e0c0c3/weights';
const scanWindowMs = 5500;
export const faceGuide = { top: 0.07, height: 0.79, aspectRatio: 0.8 };
let modelsPromise;

function loadFaceScript() {
  if (window.faceapi) return Promise.resolve(window.faceapi);

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js';
    script.integrity = 'sha384-gzn2n++arkvyhdNLmUf1s6F5NZ8iAbZ7FhIt+Zw7Jlf1n/vNTmZ3+cYr7S4ogyco';
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      if (window.faceapi) resolve(window.faceapi);
      else reject(new Error('face-api.js không khởi tạo được.'));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('Không tải được face-api.js.'));
    };
    document.head.append(script);
  });
}

export function loadFaceModels() {
  modelsPromise ??= loadFaceScript().then(async (faceApi) => {
    const { tinyFaceDetector, faceLandmark68TinyNet, faceRecognitionNet } = faceApi.nets;
    await Promise.all([tinyFaceDetector, faceLandmark68TinyNet, faceRecognitionNet].map((net) =>
      net.isLoaded ? undefined : net.loadFromUri(modelsUrl),
    ));
    return faceApi;
  }).catch((error) => {
    modelsPromise = undefined;
    throw error;
  });

  return modelsPromise;
}

async function describeFace(faceApi, input) {
  const options = new faceApi.TinyFaceDetectorOptions({ inputSize: 320 });
  const faces = await faceApi.detectAllFaces(input, options).withFaceLandmarks(true).withFaceDescriptors();
  return faces.length === 1 ? Array.from(faces[0].descriptor) : null;
}

export async function readFace(video) {
  return describeFace(await loadFaceModels(), video);
}

function guideBounds(frame, video) {
  const previewRatio = video.clientWidth / video.clientHeight;
  const visibleHeight = Math.min(frame.height, frame.width / previewRatio);
  const height = visibleHeight * faceGuide.height;
  const width = height * faceGuide.aspectRatio;
  return {
    x: (frame.width - width) / 2,
    y: (frame.height - visibleHeight) / 2 + visibleHeight * faceGuide.top,
    width,
    height,
  };
}

function facePlacement(faces, guide) {
  if (faces.length > 1) return 'faceExtraPeople';
  if (faces.length === 0) return 'faceWaiting';
  const { box } = faces[0];
  const fillsGuide = box.width >= guide.width * 0.4 && box.height >= guide.height * 0.4;
  const fits = fillsGuide && box.x >= guide.x && box.y >= guide.y
    && box.x + box.width <= guide.x + guide.width && box.y + box.height <= guide.y + guide.height;
  return fits ? 'faceHoldStill' : 'faceOutsideGuide';
}

function copyGuide(frame, region, canvas) {
  canvas.width = Math.round(region.width);
  canvas.height = Math.round(region.height);
  const context = canvas.getContext('2d');
  const middleX = canvas.width / 2;
  const middleY = canvas.height / 2;
  context.fillStyle = '#0b2540';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.beginPath();
  context.ellipse(middleX, middleY, middleX, middleY, 0, 0, Math.PI * 2);
  context.clip();
  context.drawImage(frame, region.x, region.y, region.width, region.height, 0, 0, canvas.width, canvas.height);
}

async function sampleGuide(faceApi, video, signal, onPlacement) {
  const frame = document.createElement('canvas');
  const crop = document.createElement('canvas');
  const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
  frame.width = Math.round(video.videoWidth * scale);
  frame.height = Math.round(video.videoHeight * scale);
  const context = frame.getContext('2d');
  const options = new faceApi.TinyFaceDetectorOptions({ inputSize: 320 });
  let deadlineTimer;
  const deadline = new Promise((resolve) => { deadlineTimer = setTimeout(resolve, scanWindowMs, null); });
  let placement = 'faceWaiting';

  try {
    while (!signal.aborted) {
      context.drawImage(video, 0, 0, frame.width, frame.height);
      const guide = guideBounds(frame, video);
      const faces = await Promise.race([faceApi.detectAllFaces(frame, options), deadline]);
      if (faces === null || signal.aborted) break;
      placement = facePlacement(faces, guide);
      onPlacement(placement);
      if (placement === 'faceHoldStill') copyGuide(frame, guide, crop);
      const nextFrame = new Promise((resolve) => setTimeout(resolve, 180, true));
      if (await Promise.race([nextFrame, deadline]) === null) break;
    }
  } finally {
    clearTimeout(deadlineTimer);
  }
  return !signal.aborted && placement === 'faceHoldStill' ? crop : null;
}

export async function readGuidedFace(video, signal, onPlacement) {
  const faceApi = await loadFaceModels();
  const crop = await sampleGuide(faceApi, video, signal, onPlacement);
  return crop ? describeFace(faceApi, crop) : null;
}
