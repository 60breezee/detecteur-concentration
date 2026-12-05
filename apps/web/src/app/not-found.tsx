import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-6 px-6">
      <h1 className="font-serif text-6xl leading-none tracking-tight">Page introuvable.</h1>
      <p className="text-muted">Cette adresse ne mène nulle part. Revenez à la mesure en direct.</p>
      <Link href="/" className="rounded-full bg-fg px-7 py-3 text-sm font-medium text-bg transition-opacity hover:opacity-90">
        Retour à l’accueil
      </Link>
    </main>
  );
}
