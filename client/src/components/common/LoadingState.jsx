import React from 'react';

export default function LoadingState({ label = 'Loading workspace data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 gap-3 text-ink-muted">
      <div className="w-7 h-7 border-2 border-forest/20 border-t-forest rounded-full animate-spin" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
