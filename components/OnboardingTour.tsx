'use client';

import { useEffect, useState } from 'react';

const KEY = 'pokecard_onboarding_v1';
const STEPS = [
  { icon: '📷', title: 'Scannen & Sammlung', text: 'Karten mit der Kamera scannen oder aus der Galerie wählen – JP/CN/EN/DE werden erkannt und direkt deiner Sammlung hinzugefügt.' },
  { icon: '📈', title: 'Preise & Verlauf', text: 'Jede Karte zeigt Marktpreis, Preisquelle/Konfidenz und den Preisverlauf – auch nach Zustand (NM, EX, LP …) und für Graded-Slabs.' },
  { icon: '🤝', title: 'Tauschbörse', text: 'Biete Karten an, markiere Karten als Gesucht, chatte sicher mit anderen Trainern und hinterlasse Bewertungen.' },
  { icon: '🧩', title: 'Deckbau & Profil', text: 'Baue Decks aus deiner Sammlung mit Meta-Vorschlägen und Legalitätscheck – und teile dein öffentliches Profil über deinen persönlichen Link /u/dein-name.' },
];

export default function OnboardingTour() {
  const [show, setShow] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch {
      /* ignore */
    }
  }, []);

  const close = () => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* ignore */
    }
    setShow(false);
  };

  if (!show) return null;
  const s = STEPS[step];
  const last = step >= STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[85] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-sm rounded-3xl border border-primary/30 bg-gradient-to-b from-[#0a1526] to-[#050a14] p-5 text-foreground shadow-2xl">
        <div className="flex items-center justify-between text-[10px] font-bold text-dim">
          <span>Willkommen bei PokéScan</span>
          <span>{step + 1}/{STEPS.length}</span>
        </div>
        <div className="mt-4 text-center">
          <div className="text-4xl">{s.icon}</div>
          <div className="mt-3 text-lg font-extrabold">{s.title}</div>
          <p className="mt-2 text-xs leading-relaxed text-dim">{s.text}</p>
        </div>
        <div className="mt-5 flex gap-2">
          <button onClick={close} className="flex-1 rounded-xl border border-edge px-3 py-2 text-xs font-bold text-dim">
            Überspringen
          </button>
          {step > 0 && (
            <button onClick={() => setStep((n) => n - 1)} className="rounded-xl border border-edge px-3 py-2 text-xs font-bold text-foreground">
              Zurück
            </button>
          )}
          <button
            onClick={() => (last ? close() : setStep((n) => n + 1))}
            className="flex-1 rounded-xl bg-primary px-3 py-2 text-xs font-extrabold text-background"
          >
            {last ? 'Los geht’s' : 'Weiter'}
          </button>
        </div>
      </div>
    </div>
  );
}
