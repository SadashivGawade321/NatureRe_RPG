import React from 'react';

const TONES = {
  forest: 'bg-forest-light text-forest',
  leaf: 'bg-leaf-light text-leaf',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  red: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
  neutral: 'bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-slate-300',
};

export default function StatCard({ label, value, helper, icon: Icon, tone = 'forest', onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left w-full bg-surface border border-line rounded-xl p-4 shadow-[0_1px_2px_rgba(23,77,58,0.03)] dark:shadow-none ${
        onClick ? 'hover:border-forest/40 hover:shadow-sm transition-all cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-muted truncate">{label}</p>
          <p className="text-xl sm:text-2xl font-bold text-ink mt-1 tracking-tight">{value}</p>
          {helper && <p className="text-[11px] text-ink-muted mt-1 truncate">{helper}</p>}
        </div>
        {Icon && (
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${TONES[tone] || TONES.forest}`}>
            <Icon className="w-4.5 h-4.5" />
          </div>
        )}
      </div>
    </Tag>
  );
}
