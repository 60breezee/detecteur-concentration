"use client";

import { AnimatePresence, motion } from "motion/react";
import type { AlertReason } from "@detecteur/score";
import { ALERT_LABEL } from "@/lib/labels";

const ease = [0.23, 1, 0.32, 1] as const;

/** Alerte en ligne : une barre fine et deux lignes de texte, sans boîte ni icône. */
export function AlertBanner({ reason }: { reason: AlertReason | null }) {
  return (
    <div className="min-h-[3.25rem]" role="status" aria-live="assertive">
      <AnimatePresence mode="wait">
        {reason && (
          <motion.div
            key={reason}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1, transition: { duration: 0.2, ease } }}
            exit={{ opacity: 0, transition: { duration: 0.14 } }}
            style={{ transformOrigin: "left center" }}
            className="border-l-2 border-alert pl-4"
          >
            <p className="text-[15px] font-medium">{ALERT_LABEL[reason].title}</p>
            <p className="text-[13px] text-muted">{ALERT_LABEL[reason].hint}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
