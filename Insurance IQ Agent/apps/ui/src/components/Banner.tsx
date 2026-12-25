import React from 'react';
import { AlertTriangle, ShieldCheck, Cpu } from 'lucide-react';

interface BannerProps {
  tenantName: string;
  providerStatus: string;
}

export const Banner: React.FC<BannerProps> = ({ tenantName, providerStatus }) => {
  return (
    <div className="w-full bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-indigo-500/15 border-b border-amber-500/30 px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-3 text-amber-200">
      <div className="flex items-center gap-2 font-semibold">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
        <span>DEMO ENVIRONMENT — SYNTHETIC DATA ONLY. DO NOT UPLOAD REAL CLIENT OR CLAIMANT DATA.</span>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-700/80 px-2.5 py-1 rounded-full text-slate-300">
          <Cpu className="w-3.5 h-3.5 text-indigo-400" />
          <span>Active Provider: <strong className="text-indigo-300">{providerStatus}</strong></span>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-700/80 px-2.5 py-1 rounded-full text-slate-300">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Tenant Scope: <strong className="text-emerald-300">{tenantName}</strong></span>
        </div>
      </div>
    </div>
  );
};
