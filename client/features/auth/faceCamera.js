const modelsUrl = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@8609b25a15f417398a4d2b95dc91985cd1e0c0c3/weights';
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

export async function readFace(video) {
  const faceApi = await loadFaceModels();
  const options = new faceApi.TinyFaceDetectorOptions({ inputSize: 320 });
  const faces = await faceApi.detectAllFaces(video, options).withFaceLandmarks(true).withFaceDescriptors();
  return faces.length === 1 ? Array.from(faces[0].descriptor) : null;
}
