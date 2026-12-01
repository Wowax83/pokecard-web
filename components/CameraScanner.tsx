'use client';

import { useEffect, useRef, useState } from 'react';
import { SearchResult } from '@/types';
import { scanCard } from '@/lib/api';

export default function CameraScanner({
  onResult,
}: {
  onResult: (r: SearchResult) => void;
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

    setStatus('Erkenne Karte …');
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.9),
      );
      if (!blob) {
        setStatus('Fehler: Bild konnte nicht erstellt werden.');
        return;
      }
      const result = await scanCard(blob);
      setStatus(`Erkannt: ${result.name} · ${result.set_name}`);
      onResult(result);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setStatus(`Fehler: ${msg}`);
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
