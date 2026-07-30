export function DashboardCard({ children, className = "" }) {
  return (
    <div
      className={`bg-zinc-900/70 border border-zinc-800 rounded-2xl shadow-lg shadow-black/10 ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionHeader({ icon: Icon, title, eyebrow, action }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="text-[10px] font-bold uppercase tracking-wider text-yellow-400/80">
            {eyebrow}
          </p>
        )}
        <h2 className="mt-1 flex items-center gap-2 text-sm font-semibold text-white">
          {Icon && <Icon size={16} className="text-yellow-400" />}
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

export function StatTile({ label, value, detail, icon: Icon, tone = "yellow" }) {
  const toneClass =
    tone === "orange"
      ? "text-orange-400 bg-orange-500/10 border-orange-500/20"
      : tone === "blue"
      ? "text-blue-400 bg-blue-500/10 border-blue-500/20"
      : tone === "violet"
      ? "text-violet-400 bg-violet-500/10 border-violet-500/20"
      : "text-yellow-400 bg-yellow-500/10 border-yellow-500/20";

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
      <div className="flex items-center gap-2 text-xs text-zinc-500">
        {Icon && (
          <span className={`rounded-lg border p-1.5 ${toneClass}`}>
            <Icon size={13} />
          </span>
        )}
        {label}
      </div>
      <p className="mt-3 text-xl font-extrabold tracking-tight text-white">{value}</p>
      {detail && <p className="mt-1 text-[11px] text-zinc-500">{detail}</p>}
    </div>
  );
}

export function ProgressRow({ label, value, percent, color = "bg-yellow-400" }) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between gap-3 text-xs">
        <span className="font-medium text-zinc-300">{label}</span>
        <span className="shrink-0 text-zinc-400">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
        <div
          className={`h-full rounded-full transition-all duration-300 ${color}`}
          style={{ width: `${Math.min(100, Math.max(0, percent || 0))}%` }}
        />
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/30 px-4 py-6 text-center">
      {Icon && <Icon size={24} className="mx-auto mb-3 text-zinc-600" />}
      <p className="text-sm font-semibold text-zinc-300">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-zinc-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
