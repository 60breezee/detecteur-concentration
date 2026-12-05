export type SignalStatus = "ok" | "warn" | "bad" | "idle";

function Dot({ status }: { status: SignalStatus }) {
  const base = "inline-block h-[7px] w-[7px] shrink-0 rounded-full transition-colors duration-150";
  const style: Record<SignalStatus, string> = {
    ok: "bg-accent",
    warn: "border border-accent",
    bad: "bg-alert",
    idle: "border border-faint",
  };
  return <span className={`${base} ${style[status]}`} aria-hidden />;
}

const STATUS_TEXT: Record<SignalStatus, string> = {
  ok: "normal",
  warn: "à surveiller",
  bad: "alerte",
  idle: "en attente",
};

/** Une ligne d'instrument : libellé et précision à gauche, valeur à droite, filet de progression optionnel. */
export function SignalRow({
  label,
  value,
  detail,
  status,
  progress,
}: {
  label: string;
  value: string;
  detail: string;
  status: SignalStatus;
  /** 0–1 */
  progress?: number;
}) {
  const p = progress === undefined ? null : Math.min(1, Math.max(0, progress));
  return (
    <div className="border-b border-line py-5">
      <div className="flex items-baseline justify-between gap-6">
        <div className="flex items-center gap-3">
          <Dot status={status} />
          <div>
            <dt className="text-[15px] font-medium">
              {label}
              <span className="sr-only"> — {STATUS_TEXT[status]}</span>
            </dt>
            <p className="mt-0.5 text-[13px] text-muted">{detail}</p>
          </div>
        </div>
        <dd className="font-serif text-3xl leading-none tabular-nums">{value}</dd>
      </div>
      {/* Emplacement toujours réservé : toutes les lignes gardent la même hauteur. */}
      <div className={`mt-4 h-px w-full ${p !== null ? "bg-line" : ""}`} aria-hidden>
        {p !== null && (
          <div
            className="h-px origin-left bg-accent transition-transform duration-200 ease-linear"
            style={{ transform: `scaleX(${p})` }}
          />
        )}
      </div>
    </div>
  );
}
