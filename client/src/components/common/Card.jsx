import React from 'react';

export default function Card({ title, subtitle, action, children, className = '', noPadding = false }) {
  return (
    <section
      className={`bg-surface border border-line rounded-xl shadow-[0_1px_2px_rgba(23,77,58,0.04)] ${className}`}
    >
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-line">
          <div>
            {title && <h2 className="text-base font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="flex items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </section>
  );
}
