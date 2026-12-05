"use client";

import { AnimatePresence, motion } from "motion/react";
import type { AlertReason } from "@detecteur/score";
import { ALERT_LABEL } from "@/lib/labels";

export function AlertBanner({ reason }: { reason: AlertReason | null }) {
  return (
    <AnimatePresence>
      {reason && (
        <motion.div
          key={reason}
          role="alert"
          initial={{ opacity: 0, y: -12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.98 }}
          transition={{ type: "spring", stiffness: 300, damping: 24 }}
          className="flex items-center gap-3 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-rose-100 shadow-lg shadow-rose-900/20 backdrop-blur"
        >
          <motion.span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-500/30 text-lg"
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ repeat: Infinity, duration: 1.2 }}
            aria-hidden
          >
            !
          </motion.span>
          <div>
            <div className="text-sm font-semibold">{ALERT_LABEL[reason].title}</div>
            <div className="text-xs text-rose-200/80">{ALERT_LABEL[reason].hint}</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
