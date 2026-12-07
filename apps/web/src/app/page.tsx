import { Detector } from "@/components/Detector";
import { InstallPrompt } from "@/components/InstallPrompt";
import { InstallButton } from "@/components/InstallButton";

function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4" y="11" width="16" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export default function Home() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1320px] flex-col px-6 sm:px-10 lg:px-14">
      <header className="rise flex items-center justify-between py-6 sm:py-8" style={{ "--i": 0 } as React.CSSProperties}>
        <span className="font-serif text-2xl tracking-tight">Concentration</span>
        <span className="flex items-center gap-2 text-[13px] text-muted">
          <LockIcon />
          Analyse sur l’appareil
        </span>
      </header>

      <main id="contenu" className="flex-1">
        <Detector />
      </main>

      <footer className="mt-24 flex flex-col gap-2 border-t border-line py-8 text-[13px] text-muted sm:flex-row sm:justify-between">
        <p>Yeux, clignements, bâillements, tête, regard et présence composent un score de 0 à 100.</p>
        <p>Prototype · étape 1</p>
      </footer>

      <InstallPrompt />
      <InstallButton />
    </div>
  );
}
