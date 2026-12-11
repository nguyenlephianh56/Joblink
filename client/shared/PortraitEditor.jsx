import { useEffect, useId, useRef, useState } from 'react';
import { Button } from './FormControls.jsx';
import { getCropBounds, initialCrop, portraitAccept, preparePortrait } from './portrait.js';

const optionStyle = 'inline-flex min-h-11 w-fit items-center justify-center rounded-xl border border-brand-line bg-brand-surface px-4 py-2 font-semibold text-brand-link hover:bg-brand-tint';

export function PortraitFrame({ photo, className = '', alt = '' }) {
  const { side, left, top } = getCropBounds(photo);
  const percentage = (value) => `${value / side * 100}%`;
  return (
    <div className={`relative aspect-square shrink-0 overflow-hidden rounded-full bg-brand-tint ${className}`}>
      <img
        alt={alt}
        src={photo.src}
        draggable={false}
        className="pointer-events-none absolute max-w-none select-none"
        style={{ width: percentage(photo.width), height: percentage(photo.height), left: percentage(-left), top: percentage(-top) }}
      />
    </div>
  );
}

export function PortraitPicker({ label, copy, onSelect, disabled }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function choose(event) {
    const [file] = event.currentTarget.files;
    event.currentTarget.value = '';
    if (!file) return;
    setError('');
    setLoading(true);
    try {
      onSelect(await preparePortrait(file));
    } catch (failure) {
      setError(['fileSize', 'fileType'].includes(failure.message) ? failure.message : 'fileRead');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-2">
      <label className={`relative cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-link ${optionStyle}`}>
        <span aria-hidden="true">{loading ? copy.loading : label}</span>
        <input type="file" aria-label={label} accept={portraitAccept} disabled={disabled || loading} onChange={choose} className="absolute inset-0 w-full cursor-pointer opacity-0" />
      </label>
      {error && <p role="alert" className="text-sm text-rose-800">{copy[error]}</p>}
    </div>
  );
}

function CropSliders({ photo, setCrop, copy, disabled }) {
  const { side } = getCropBounds(photo);
  const controls = [
    { name: 'zoom', min: 1, max: 3, step: 0.05, available: true },
    { name: 'x', min: 0, max: 100, step: 1, available: photo.width - side > 0.01 },
    { name: 'y', min: 0, max: 100, step: 1, available: photo.height - side > 0.01 },
  ];
  return (
    <div className="grid gap-2">
      {controls.map(({ name, min, max, step, available }) => (
        <label key={name} className="grid grid-cols-[minmax(5.5rem,1fr)_2fr] items-center gap-2 text-sm font-medium">
          <span>{copy[name]}</span>
          <input type="range" name={name} min={min} max={max} step={step} value={photo.crop[name]} disabled={disabled || !available}
            onChange={(event) => setCrop({ ...photo.crop, [name]: Number(event.currentTarget.value) })} className="min-h-8 w-full accent-brand-link disabled:opacity-40" />
        </label>
      ))}
    </div>
  );
}

function CropViewport({ photo, setCrop, disabled }) {
  const drag = useRef(null);

  function start(event) {
    if (disabled || event.button !== 0 || !event.isPrimary) return;
    const { side } = getCropBounds(photo);
    const size = event.currentTarget.clientWidth;
    drag.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY, crop: photo.crop,
      overflowX: size * (photo.width / side - 1), overflowY: size * (photo.height / side - 1),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event) {
    const origin = drag.current;
    if (!origin || origin.id !== event.pointerId) return;
    const position = (offset, overflow, previous) => overflow > 0
      ? Math.round(Math.max(0, Math.min(100, previous - offset / overflow * 100)))
      : previous;
    setCrop({
      ...origin.crop,
      x: position(event.clientX - origin.x, origin.overflowX, origin.crop.x),
      y: position(event.clientY - origin.y, origin.overflowY, origin.crop.y),
    });
  }

  return (
    <div className="mx-auto w-full max-w-54 cursor-grab touch-none rounded-full outline-2 outline-offset-2 outline-brand-line active:cursor-grabbing"
      onPointerDown={start} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
      <PortraitFrame photo={photo} className="w-full" />
    </div>
  );
}

export default function PortraitEditor({ photo, copy, error, onApply, onClose }) {
  const titleId = useId();
  const dialog = useRef(null);
  const applying = useRef(false);
  const [crop, setCrop] = useState(photo.crop);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const draft = { ...photo, crop };

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function apply() {
    if (applying.current) return;
    applying.current = true;
    setPending(true);
    setFailed(false);
    try {
      await onApply(draft);
    } catch {
      setFailed(true);
    } finally {
      applying.current = false;
      setPending(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); if (!applying.current) onClose(); }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl border border-brand-line bg-brand-surface p-4 text-brand-ink shadow-xl backdrop:bg-brand-navy/50 sm:p-6">
      <div className="grid gap-4">
        <div>
          <h2 id={titleId} className="font-serif text-2xl font-semibold">{copy.editor}</h2>
          <p className="mt-1 text-sm text-brand-muted">{copy.cropHelp}</p>
        </div>
        <CropViewport photo={draft} setCrop={setCrop} disabled={pending} />
        <CropSliders photo={draft} setCrop={setCrop} copy={copy} disabled={pending} />
        {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
        {failed && <p role="alert" className="text-sm text-rose-800">{copy.fileRead}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button secondary disabled={pending} onClick={() => setCrop(initialCrop)}>{copy.reset}</Button>
          <Button secondary disabled={pending} onClick={onClose}>{copy.cancel}</Button>
          <Button disabled={pending} onClick={apply}>{pending ? copy.loading : copy.apply}</Button>
        </div>
      </div>
    </dialog>
  );
}
