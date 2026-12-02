import { useCallback, useEffect, useRef, useState } from 'react';
import { loadFaceModels, readFace } from './faceCamera.js';
import { Button as AuthButton } from '../../shared/FormControls.jsx';

function stopStream(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}

function useFaceCapture(onCapture) {
  const video = useRef(null);
  const stream = useRef(null);
  const attempt = useRef(null);
  const [phase, setPhase] = useState('idle');
  const [error, setError] = useState('');

  const stopCamera = useCallback(() => {
    attempt.current?.abort();
    attempt.current = null;
    stopStream(stream.current);
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }, []);
  useEffect(() => stopCamera, [stopCamera]);

  function cancel() {
    stopCamera();
    setPhase('idle');
    setError('');
  }

  async function start() {
    if (attempt.current) return;
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('cameraUnsupported');
      return;
    }

    const controller = new AbortController();
    attempt.current = controller;
    setPhase('starting');
    const models = await loadFaceModels().catch(() => null);
    if (controller.signal.aborted) return;
    if (!models) {
      cancel();
      setError('cameraModelError');
      return;
    }
    await openVideo(controller);
  }

  async function openVideo(controller) {
    try {
      const acquired = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      if (controller.signal.aborted) {
        stopStream(acquired);
        return;
      }
      stream.current = acquired;
      video.current.srcObject = acquired;
      await video.current.play();
      if (!controller.signal.aborted) setPhase('ready');
    } catch (cameraError) {
      if (controller.signal.aborted) return;
      cancel();
      setError(cameraError.name === 'NotAllowedError' ? 'cameraPermission' : 'cameraUnavailable');
    }
  }

  async function scan() {
    const controller = attempt.current;
    if (!controller || phase !== 'ready') return;
    setPhase('scanning');
    setError('');

    let face;
    try {
      face = await readFace(video.current);
    } catch {
      if (!controller.signal.aborted) setError('faceScanError');
    }
    if (controller.signal.aborted) return;
    if (!face) {
      if (face === null) setError('faceCountError');
      setPhase('ready');
      return;
    }

    cancel();
    onCapture(face);
  }

  return { video, phase, error, start, scan, cancel };
}

export default function FaceCapture({ onCapture, startLabel, disabled, text }) {
  const { video, phase, error, start, scan, cancel } = useFaceCapture(onCapture);

  return (
    <div className="grid gap-3">
      {phase === 'idle' ? (
        <AuthButton disabled={disabled} onClick={start}>{startLabel}</AuthButton>
      ) : (
        <div className="grid gap-3">
          <video ref={video} autoPlay muted playsInline className="aspect-video w-full max-w-lg -scale-x-100 rounded-xl bg-brand-navy object-contain" />
          <p role="status" className="text-sm text-brand-muted">{text[{
            starting: 'cameraLoading', ready: 'cameraHint', scanning: 'cameraScanning',
          }[phase]]}</p>
          <div className="flex flex-wrap gap-2">
            <AuthButton disabled={disabled || phase !== 'ready'} onClick={scan}>{text.scanFace}</AuthButton>
            <AuthButton secondary onClick={cancel}>{text.cancelCamera}</AuthButton>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-rose-800">{text[error]}</p>}
    </div>
  );
}
