import { Globe } from 'lucide-react';
import { API_ORIGIN } from '../../data/apiRegistry';
import { CopyButton } from '../ui/CopyButton';

export function BaseUrlBox() {
  return (
    <div className="rounded-xl bg-[#131A2A] border border-white/[0.08] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
          <Globe className="w-3.5 h-3.5 text-[#F97316]" />
          <span>Base URL Production</span>
        </div>
        <span className="text-[11px] font-mono text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/25 px-2 py-0.5 rounded">
          HTTPS • Edge Cached
        </span>
      </div>

      {/* Full-width non-truncated URL container */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg bg-[#090D16] border border-white/[0.08] px-3.5 py-3">
        <code className="font-mono text-sm sm:text-base text-[#F4F4F5] break-all select-all">
          {API_ORIGIN}
        </code>
        <CopyButton
          text={API_ORIGIN}
          label="Copy Base URL"
          className="w-full sm:w-auto"
        />
      </div>
    </div>
  );
}
