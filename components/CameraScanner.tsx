'use client';

import { useEffect, useRef, useState } from 'react';

export default function CameraScanner({
  onResult,
}: {
  onResult: (q: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setRunning(true);
      setStatus('Kamera läuft — Karte ins Bild halten.');
    } catch (e) {
      const name = e instanceof Error ? e.name : 'unbekannt';
      setStatus(`Kamera nicht verfügbar (${name}). Erfordert HTTPS + Berechtigung.`);
    }
  }

  async function snap() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);

    // Nur obere Hälfte (Kartenname steht oben) -> Nummer/Set unten ignorieren
    const topH = Math.floor(canvas.height * 0.5);
    const crop = document.createElement('canvas');
    crop.width = canvas.width;
    crop.height = topH;
    crop
      .getContext('2d')
      ?.drawImage(canvas, 0, 0, canvas.width, topH, 0, 0, canvas.width, topH);

    setStatus('Erkenne Text …');
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng+deu');
      const { data } = await worker.recognize(crop);
      await worker.terminate();
      const text = (data.text || '').trim();
      setStatus(`Erkannt: „${text.slice(0, 120)}“`);
      const bestLine =
        text
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => /[A-Za-zÄÖÜäöü]/.test(l))
          .sort(
            (a, b) =>
              (b.match(/[A-Za-zÄÖÜäöü]/g) || []).length -
              (a.match(/[A-Za-zÄÖÜäöü]/g) || []).length,
          )[0] || text;
      if (bestLine) onResult(bestLine);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setStatus(`OCR-Fehler: ${msg}`);
    }
  }

  return (
    <div className="px-5 pt-3">
      <video
        ref={videoRef}
        playsInline
        muted
        className="w-full rounded-2xl bg-background"
      />
      <div className="mt-3 flex gap-2">
        {!running ? (
          <button
            onClick={start}
            className="flex-1 rounded-xl bg-primary py-3 text-[15px] font-bold text-background"
          >
            Kamera starten
          </button>
        ) : (
          <button
            onClick={snap}
            className="flex-1 rounded-xl bg-surface-light py-3 text-[15px] font-bold text-foreground"
          >
            Foto + erkennen
          </button>
        )}
      </div>
      {status && (
        <div className="mt-3 text-center text-[13px] text-dim">{status}</div>
      )}
    </div>
  );
}
