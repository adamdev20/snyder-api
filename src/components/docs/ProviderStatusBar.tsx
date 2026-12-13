import { ExternalLink } from 'lucide-react';
import type { ApiProvider } from '../../types/api';

interface ProviderStatusBarProps {
  provider: ApiProvider;
}

export function ProviderStatusBar({ provider }: ProviderStatusBarProps) {
  return (
    <div className="rounded-xl bg-[#131A2A] border border-white/[0.08] px-4 py-3 space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs sm:text-sm">
          <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
          <span className="text-[#A1A1AA]">Provider Aktif:</span>
          <span className="font-mono font-semibold text-[#F4F4F5]">
            {provider.label} ({provider.engine})
          </span>
        </div>

        <a
          href={provider.upstreamUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-[#FDBA74] hover:underline break-all"
        >
          <span>{provider.upstreamUrl}</span>
          <ExternalLink className="w-3 h-3 shrink-0" />
        </a>
      </div>

      {provider.note && <p className="text-xs text-[#A1A1AA]">{provider.note}</p>}
    </div>
  );
}
