import { Play } from 'lucide-react';
import type { ApiCategory, ApiEndpoint, ApiProvider } from '../../types/api';
import {
  API_ORIGIN,
  resolveEndpointDisplayPath,
  resolveEndpointExamplePath,
} from '../../data/apiRegistry';
import { EndpointPath } from './EndpointPath';
import { CopyButton } from '../ui/CopyButton';

interface EndpointCardProps {
  category: ApiCategory;
  endpoint: ApiEndpoint;
  provider?: ApiProvider;
  onTest: (endpoint: ApiEndpoint) => void;
}

export function EndpointCard({ category, endpoint, provider, onTest }: EndpointCardProps) {
  const displayPath = resolveEndpointDisplayPath(category, endpoint, provider);
  const examplePath = resolveEndpointExamplePath(category, endpoint, provider);
  const fullExampleUrl = `${API_ORIGIN}${examplePath}`;

  return (
    <article className="rounded-xl bg-[#131A2A] border border-white/[0.08] border-l-[3px] border-l-[#F97316] p-4 sm:p-5 space-y-3.5">
      {/* Row 1: Full-width endpoint title (never squished horizontally next to buttons) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base sm:text-lg font-semibold text-[#F4F4F5] leading-snug">
          {endpoint.title}
        </h3>
        {endpoint.responseType === 'image' && (
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/30">
            Binary Image
          </span>
        )}
      </div>

      {/* Row 2: METHOD /path monospace block with highlighted :params */}
      <EndpointPath method={endpoint.method} path={displayPath} />

      {/* Row 3: Description, parameter table (if any), and example path */}
      <div className="space-y-3">
        <p className="text-sm text-[#A1A1AA] leading-relaxed">{endpoint.description}</p>

        {endpoint.params.length > 0 && (
          <div className="rounded-lg border border-white/[0.08] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#090D16] border-b border-white/[0.08] text-[#A1A1AA]">
                    <th className="py-2 px-3 font-medium">Parameter</th>
                    <th className="py-2 px-3 font-medium">Lokasi</th>
                    <th className="py-2 px-3 font-medium">Status</th>
                    <th className="py-2 px-3 font-medium">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {endpoint.params.map((param) => (
                    <tr key={param.name} className="bg-[#131A2A]/60">
                      <td className="py-2 px-3 font-mono text-[#FDBA74] font-medium whitespace-nowrap">
                        {param.name}
                      </td>
                      <td className="py-2 px-3 font-mono text-[#A1A1AA] whitespace-nowrap">
                        {param.in}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        {param.required ? (
                          <span className="text-[11px] font-mono text-[#F97316]">wajib</span>
                        ) : (
                          <span className="text-[11px] font-mono text-[#A1A1AA]">opsional</span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-[#A1A1AA]">{param.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="text-xs font-mono text-[#A1A1AA] bg-[#090D16]/70 border border-white/[0.06] rounded-lg px-3 py-2 break-all">
          <span className="text-[#A1A1AA]/70 select-none">Contoh: </span>
          <span className="text-[#F4F4F5]">{examplePath}</span>
        </div>
      </div>

      {/* Row 4: Action buttons (Copy Path and Test API) */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <CopyButton
          text={fullExampleUrl}
          label="Copy URL"
          copiedLabel="URL Copied"
          className="flex-1 sm:flex-initial"
        />

        <button
          type="button"
          onClick={() => onTest(endpoint)}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-[#0B0F19] font-semibold px-3.5 py-1.5 text-xs transition-colors cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Test API</span>
        </button>
      </div>
    </article>
  );
}
