import type { HttpMethod } from '../../types/api';

interface EndpointPathProps {
  method: HttpMethod;
  path: string;
}

const METHOD_COLORS: Record<HttpMethod, string> = {
  GET: 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30',
  POST: 'bg-[#3B82F6]/15 text-[#3B82F6] border-[#3B82F6]/30',
  PUT: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  DELETE: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
};

export function EndpointPath({ method, path }: EndpointPathProps) {
  // Highlight dynamic segments like :slug or :serverId in #FDBA74
  const segments = path.split(/(:[a-zA-Z0-9_]+)/g);

  return (
    <div className="flex items-center gap-2.5 rounded-lg bg-[#090D16] border border-white/[0.08] px-3 py-2.5 overflow-x-auto">
      <span
        className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded border shrink-0 ${METHOD_COLORS[method]}`}
      >
        {method}
      </span>
      <code className="font-mono text-xs sm:text-sm text-[#F4F4F5] whitespace-nowrap">
        {segments.map((part, idx) =>
          part.startsWith(':') ? (
            <span key={idx} className="text-[#FDBA74] font-semibold">
              {part}
            </span>
          ) : (
            <span key={idx}>{part}</span>
          )
        )}
      </code>
    </div>
  );
}
