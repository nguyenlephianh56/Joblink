import { useCallback, useEffect, useRef, useState } from 'react';
import { faceGuide, loadFaceModels, readFace, readGuidedFace } from './faceCamera.js';
import { Button as AuthButton } from '../../shared/FormControls.jsx';

function stopStream(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}

function useFaceCapture(onCapture, guided, onOpen) {
  const video = useRef(null);
  const stream = useRef(null);
  const attempt = useRef(null);
  const [phase, setPhase] = useState('idle');
  const [placement, setPlacement] = useState('faceWaiting');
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
    onOpen?.();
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
    setPlacement('faceWaiting');
    setError('');

    let face;
    try {
      face = guided
        ? await readGuidedFace(video.current, controller.signal, setPlacement)
        : await readFace(video.current);
    } catch {
      if (!controller.signal.aborted) setError('faceScanError');
    }
    if (controller.signal.aborted) return;
    if (!face) {
      if (face === null) setError(guided ? 'faceSignInFailed' : 'faceCountError');
      setPhase('ready');
      return;
    }

    cancel();
    onCapture(face);
  }

  return { video, phase, placement, error, start, scan, cancel };
}

function FacePreview({ video, guided, phase, placement }) {
  const scanning = phase === 'scanning';
  let outline = 'border-sky-200';
  if (scanning && placement === 'faceHoldStill') outline = 'border-emerald-300';
  if (scanning && placement === 'faceExtraPeople') outline = 'border-amber-300';
  return (
    <div className={`relative isolate w-full max-w-lg overflow-hidden rounded-xl bg-brand-navy ${guided ? 'aspect-[4/3] sm:aspect-video' : 'aspect-video'}`}>
      <video ref={video} autoPlay muted playsInline className={`block size-full -scale-x-100 ${guided ? 'object-cover' : 'object-contain'}`} />
      {guided && phase !== 'starting' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className={`absolute left-1/2 z-10 -translate-x-1/2 rounded-[50%] border-2 shadow-[0_0_0_100vmax_rgba(8,22,40,.53)] transition-colors ${outline}`}
            style={{ top: `${faceGuide.top * 100}%`, height: `${faceGuide.height * 100}%`, aspectRatio: faceGuide.aspectRatio }} />
          <div className={`absolute -bottom-[16%] left-1/2 z-10 h-[29%] w-[54%] -translate-x-1/2 rounded-[50%] border-t-2 opacity-70 ${outline}`} />
        </div>
      )}
    </div>
  );
}

export default function FaceCapture({ onCapture, onOpen, startLabel, disabled, text, guided = false }) {
  const { video, phase, placement, error, start, scan, cancel } = useFaceCapture(onCapture, guided, onOpen);
  const messages = {
    starting: 'cameraLoading',
    ready: guided ? 'faceGuideHint' : 'cameraHint',
    scanning: guided ? placement : 'cameraScanning',
  };
  const crowded = guided && placement === 'faceExtraPeople'
    && (phase === 'scanning' || (phase === 'ready' && error === 'faceSignInFailed'));
  const status = crowded ? 'faceExtraPeople' : messages[phase];

  return (
    <div className="grid gap-3">
      {phase === 'idle' ? (
        <AuthButton disabled={disabled} onClick={start}>{startLabel}</AuthButton>
      ) : (
        <div className="grid gap-3">
          <FacePreview video={video} guided={guided} phase={phase} placement={placement} />
          <p role="status" className={`flex min-h-5 items-start gap-2 text-sm ${crowded ? 'font-medium text-brand-gold-ink' : 'text-brand-muted'}`}>
            {phase === 'scanning' && <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-blue motion-safe:animate-pulse" />}
            {text[status]}
          </p>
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
