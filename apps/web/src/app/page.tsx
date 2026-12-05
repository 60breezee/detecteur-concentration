import { Detector } from "@/components/Detector";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:py-12">
      <header className="flex flex-col gap-3">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-1 text-xs font-medium text-sky-300">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
          Prototype · Étape 1
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Détecteur de <span className="bg-gradient-to-r from-sky-300 to-violet-300 bg-clip-text text-transparent">concentration</span>
        </h1>
        <p className="max-w-2xl text-slate-400">
          Votre webcam est analysée directement dans le navigateur (MediaPipe). Aucune image ne quitte
          votre appareil : seul un résumé chiffré de la session est envoyé à l&apos;API.
        </p>
      </header>
      <Detector />
      <footer className="pb-4 text-center text-xs text-slate-500">
        Yeux (EAR), clignements, bâillements (MAR), orientation de la tête, regard et présence →
        score de 0 à 100.
      </footer>
    </main>
  );
}
