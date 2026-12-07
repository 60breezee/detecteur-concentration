"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";

export function InstallPrompt() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isInStandaloneMode = "standalone" in window.navigator && (window.navigator as any).standalone;
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
    
    if (isIos && !isInStandaloneMode && isSafari) {
      const dismissed = localStorage.getItem("install-prompt-dismissed");
      if (!dismissed) {
        setTimeout(() => setShow(true), 2000);
      }
    }
  }, []);

  const dismiss = () => {
    setShow(false);
    localStorage.setItem("install-prompt-dismissed", "true");
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md"
        >
          <div className="rounded-[var(--radius-panel)] border border-line bg-surface/95 p-4 backdrop-blur-sm shadow-lg">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <p className="text-sm font-medium text-fg">Installer l'application</p>
                <p className="mt-1 text-xs text-muted">
                  Appuyez sur{" "}
                  <svg
                    className="inline-block h-4 w-4"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                    aria-label="icône partager"
                  >
                    <path d="M10 3.5a.75.75 0 0 1 .75.75v8.69l2.22-2.22a.75.75 0 1 1 1.06 1.06l-3.5 3.5a.75.75 0 0 1-1.06 0l-3.5-3.5a.75.75 0 1 1 1.06-1.06l2.22 2.22V4.25A.75.75 0 0 1 10 3.5ZM4.5 15a.75.75 0 0 0 0 1.5h11a.75.75 0 0 0 0-1.5h-11Z" />
                  </svg>{" "}
                  puis « Sur l'écran d'accueil »
                </p>
              </div>
              <button
                onClick={dismiss}
                className="text-muted hover:text-fg transition-colors"
                aria-label="Fermer"
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
