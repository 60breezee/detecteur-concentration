"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallButton() {
  const [show, setShow] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    // Check if already in standalone mode
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;

    if (!isStandalone) {
      setShow(true);
    }

    // Listen for beforeinstallprompt (Chrome, Edge, Android)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleClick = async () => {
    // If we have a deferred prompt (Chrome/Edge/Android), use it
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === "accepted") {
        setShow(false);
      }
      setDeferredPrompt(null);
    } else {
      // Otherwise, show instructions sheet
      setSheetOpen(true);
    }
  };

  const handleClose = () => {
    setSheetOpen(false);
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && sheetOpen) {
        handleClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [sheetOpen]);

  if (!show) return null;

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  const isIOSChrome = /CriOS/.test(navigator.userAgent);
  const isIOSFirefox = /FxiOS/.test(navigator.userAgent);
  const isIOSInAppBrowser = isIOS && !isSafari && !isIOSChrome && !isIOSFirefox;

  return (
    <>
      <button
        onClick={handleClick}
        className="fixed right-4 top-[calc(env(safe-area-inset-top)+1rem)] z-40 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface/90 backdrop-blur-sm transition-colors duration-200 hover:border-accent hover:bg-surface"
        aria-label="Installer l'app"
        style={{ touchAction: "manipulation" }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-fg"
          aria-hidden="true"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
      </button>

      <AnimatePresence>
        {sheetOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 bg-bg/80 backdrop-blur-sm"
              onClick={handleClose}
            />
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md rounded-t-[var(--radius-panel)] border-t border-line bg-surface p-6 shadow-2xl sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-[var(--radius-panel)] sm:border"
              style={{ maxHeight: "80vh", overflowY: "auto" }}
            >
              <div className="mb-4 flex items-start justify-between">
                <h2 className="font-serif text-xl text-fg">Installer l'application</h2>
                <button
                  onClick={handleClose}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-line hover:text-fg"
                  aria-label="Fermer"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {isIOS && isSafari ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted">
                    Pour installer l'app sur votre écran d'accueil :
                  </p>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3 rounded-lg bg-bg/50 p-3">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/20 text-sm font-medium text-accent">
                        1
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-fg">
                          Appuyez sur le bouton{" "}
                          <svg
                            className="inline-block h-4 w-4"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                            aria-label="Partager"
                          >
                            <path d="M10 3.5a.75.75 0 0 1 .75.75v8.69l2.22-2.22a.75.75 0 1 1 1.06 1.06l-3.5 3.5a.75.75 0 0 1-1.06 0l-3.5-3.5a.75.75 0 1 1 1.06-1.06l2.22 2.22V4.25A.75.75 0 0 1 10 3.5ZM4.5 15a.75.75 0 0 0 0 1.5h11a.75.75 0 0 0 0-1.5h-11Z" />
                          </svg>{" "}
                          <span className="font-medium">Partager</span> en bas de Safari
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 rounded-lg bg-bg/50 p-3">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/20 text-sm font-medium text-accent">
                        2
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-fg">
                          Sélectionnez{" "}
                          <span className="font-medium">« Sur l'écran d'accueil »</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : isIOSChrome || isIOSFirefox || isIOSInAppBrowser ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted">
                    L'installation nécessite Safari sur iOS.
                  </p>
                  <div className="rounded-lg bg-bg/50 p-3">
                    <p className="text-sm text-fg">
                      Ouvrez cette page dans <span className="font-medium">Safari</span> pour installer
                      l'application sur votre écran d'accueil.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-muted">
                    Cette application peut être installée sur votre appareil.
                  </p>
                  <div className="rounded-lg bg-bg/50 p-3">
                    <p className="text-sm text-fg">
                      Utilisez le menu de votre navigateur (•••) et recherchez l'option{" "}
                      <span className="font-medium">« Installer »</span> ou{" "}
                      <span className="font-medium">« Ajouter à l'écran d'accueil »</span>.
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
