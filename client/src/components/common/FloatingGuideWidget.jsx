import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Trees, X, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * Temporary floating right-corner Tree Chatbot button.
 * Appears ONLY on the landing/login page before sign-in, and disappears once logged in.
 */
export default function FloatingGuideWidget() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [bubbleDismissed, setBubbleDismissed] = useState(false);

  // Limit strictly to the landing/login page when not signed in
  if (loading || user || location.pathname !== '/login') return null;

  const openGuide = () => {
    navigate('/project-guide');
  };

  return (
    <div className="fixed bottom-16 lg:bottom-6 right-4 sm:right-6 z-40 flex flex-col items-end gap-2.5 print:hidden">
      {/* Chatbot-style Pop-up Callout Bubble */}
      {!bubbleDismissed && (
        <div className="max-w-[270px] sm:max-w-xs bg-surface border border-forest/30 rounded-2xl rounded-br-sm shadow-xl p-3.5 text-xs animate-bounce-subtle">
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={openGuide}
              className="text-left group flex-1"
            >
              <div className="flex items-center gap-1.5 text-forest font-bold mb-1">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Temporary Demo Guide</span>
              </div>
              <p className="text-ink leading-relaxed font-medium">
                &ldquo;This is a demo. Please read this for how actually the project works.&rdquo;
              </p>
              <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-forest group-hover:underline">
                Open Full Project Walkthrough <ArrowRight className="w-3 h-3" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => setBubbleDismissed(true)}
              className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-canvas shrink-0"
              aria-label="Dismiss demo notice"
              title="Dismiss message"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Floating Tree Chatbot Button */}
      <button
        type="button"
        onClick={openGuide}
        title="How Nature:re Urban Works (Temporary Demo Guide)"
        aria-label="Open Project Working & Demo Guide"
        className="group relative flex items-center gap-2.5 px-4 py-3 rounded-full bg-forest hover:bg-forest-dark text-white shadow-lg hover:shadow-xl transition-all border border-emerald-400/30"
      >
        <span className="relative flex items-center justify-center w-7 h-7 rounded-full bg-white/15">
          <Trees className="w-4 h-4 text-emerald-200 group-hover:scale-110 transition-transform" />
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-forest" />
        </span>
        <span className="text-xs font-bold tracking-wide pr-0.5">
          How It Works
        </span>
      </button>
    </div>
  );
}
