import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Clock, Play, RotateCcw, X } from 'lucide-react';
import type { ApiCategory, ApiEndpoint, ApiProvider } from '../../types/api';
import { API_ORIGIN, resolveEndpointDisplayPath } from '../../data/apiRegistry';
import { CopyButton } from '../ui/CopyButton';

interface ApiTesterModalProps {
  category: ApiCategory;
  endpoint: ApiEndpoint | null;
  provider?: ApiProvider;
  onClose: () => void;
}

export function ApiTesterModal({
  category,
  endpoint,
  provider,
  onClose,
}: ApiTesterModalProps) {
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [statusText, setStatusText] = useState<string>('');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [responseBody, setResponseBody] = useState<string>('');
  const [imageObjectUrl, setImageObjectUrl] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Initialize parameter values when endpoint changes
  useEffect(() => {
    if (!endpoint) return;
    const initial: Record<string, string> = {};
    for (const p of endpoint.params) {
      initial[p.name] = p.example || p.defaultValue || '';
    }
    setParamValues(initial);
    setStatusCode(null);
    setStatusText('');
    setLatencyMs(null);
    setResponseBody('');
    setFetchError(null);
    setImageObjectUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, [endpoint, provider]);

  // Escape key & scroll lock
  useEffect(() => {
    if (!endpoint) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [endpoint, onClose]);

  const builtUrl = useMemo(() => {
    if (!endpoint) return '';
    let path = resolveEndpointDisplayPath(category, endpoint, provider);

    // Replace path parameters
    for (const param of endpoint.params.filter((p) => p.in === 'path')) {
      const val = (paramValues[param.name] ?? '').trim() || `:${param.name}`;
      path = path.replace(`:${param.name}`, encodeURIComponent(val));
    }

    // Append query parameters
    const searchParams = new URLSearchParams();
    for (const param of endpoint.params.filter((p) => p.in === 'query')) {
      const val = (paramValues[param.name] ?? '').trim();
      if (val !== '') {
        searchParams.set(param.name, val);
      }
    }

    const queryString = searchParams.toString();
    return `${API_ORIGIN}${path}${queryString ? `?${queryString}` : ''}`;
  }, [category, endpoint, provider, paramValues]);

  if (!endpoint) return null;

  const handleSendRequest = async () => {
    setLoading(true);
    setFetchError(null);
    setResponseBody('');
    setStatusCode(null);
    setImageObjectUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    const start = performance.now();

    try {
      const res = await fetch(builtUrl, {
        method: endpoint.method,
        signal: controller.signal,
      });

      const elapsed = Math.round(performance.now() - start);
      setLatencyMs(elapsed);
      setStatusCode(res.status);
      setStatusText(res.statusText || (res.ok ? 'OK' : 'Error'));

      const contentType = res.headers.get('content-type') || '';

      if (contentType.startsWith('image/')) {
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);
        setImageObjectUrl(objUrl);
      } else {
        const rawText = await res.text();
        try {
          const parsed = JSON.parse(rawText);
          setResponseBody(JSON.stringify(parsed, null, 2));
        } catch {
          setResponseBody(rawText || '(Empty response body)');
        }
      }
    } catch (err) {
      const elapsed = Math.round(performance.now() - start);
      setLatencyMs(elapsed);
      if (err instanceof DOMException && err.name === 'AbortError') {
        setFetchError('Request timeout melebihi 15 detik.');
      } else {
        setFetchError(
          err instanceof Error
            ? `Gagal menghubungi server: ${err.message}`
            : 'Terjadi kesalahan jaringan saat memanggil API.'
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const handleResetParams = () => {
    const initial: Record<string, string> = {};
    for (const p of endpoint.params) {
      initial[p.name] = p.example || p.defaultValue || '';
    }
    setParamValues(initial);
  };

  const isSuccessStatus = statusCode !== null && statusCode >= 200 && statusCode < 300;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
      />

      {/* Modal Box */}
      <div className="relative z-10 w-full sm:max-w-2xl max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#131A2A] border border-white/[0.1] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <div className="min-w-0 pr-4">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#F97316]">
              Live API Tester
            </span>
            <h3 className="text-base font-semibold text-[#F4F4F5] truncate">
              {endpoint.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tester"
            className="p-1.5 rounded-lg bg-[#090D16] border border-white/[0.08] text-[#A1A1AA] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Request URL Preview */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#A1A1AA]">Target Request URL</span>
              <CopyButton text={builtUrl} label="Copy URL" variant="subtle" />
            </div>
            <div className="rounded-lg bg-[#090D16] border border-white/[0.08] px-3 py-2.5 font-mono text-xs text-[#F4F4F5] break-all">
              <span className="text-[#10B981] font-bold mr-2">{endpoint.method}</span>
              <span>{builtUrl}</span>
            </div>
          </div>

          {/* Dynamic Parameter Inputs */}
          {endpoint.params.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Parameter ({endpoint.params.length})
                </span>
                <button
                  type="button"
                  onClick={handleResetParams}
                  className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] hover:text-[#F4F4F5] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Contoh</span>
                </button>
              </div>

              <div className="space-y-3">
                {endpoint.params.map((param) => (
                  <div key={param.name} className="space-y-1">
                    <label className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[#FDBA74] font-medium">
                        {param.name}{' '}
                        <span className="text-[#A1A1AA] font-normal">({param.in})</span>
                      </span>
                      <span className="text-[11px] font-mono text-[#A1A1AA]">
                        {param.required ? 'wajib' : 'opsional'}
                      </span>
                    </label>
                    <input
                      type="text"
                      value={paramValues[param.name] ?? ''}
                      onChange={(e) =>
                        setParamValues((prev) => ({
                          ...prev,
                          [param.name]: e.target.value,
                        }))
                      }
                      placeholder={param.example || `Masukkan ${param.name}...`}
                      className="w-full rounded-lg bg-[#090D16] border border-white/[0.1] focus:border-[#F97316] focus:outline-none px-3 py-2 font-mono text-xs text-[#F4F4F5] placeholder:text-[#A1A1AA]/40"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Send Button */}
          <button
            type="button"
            onClick={handleSendRequest}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-[#0B0F19] font-semibold py-2.5 px-4 text-sm transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{loading ? 'Mengirim Request...' : 'Send Request'}</span>
          </button>

          {/* Response Viewer */}
          {(statusCode !== null || fetchError) && (
            <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {statusCode !== null && (
                    <span
                      className={`font-mono text-xs font-semibold px-2.5 py-0.5 rounded border ${
                        isSuccessStatus
                          ? 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30'
                          : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                      }`}
                    >
                      {statusCode} {statusText}
                    </span>
                  )}
                  {latencyMs !== null && (
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[#A1A1AA]">
                      <Clock className="w-3.5 h-3.5" />
                      {latencyMs} ms
                    </span>
                  )}
                </div>

                {responseBody && (
                  <CopyButton
                    text={responseBody}
                    label="Copy Response"
                    variant="subtle"
                  />
                )}
              </div>

              {fetchError && (
                <div className="flex items-start gap-2 rounded-lg bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{fetchError}</span>
                </div>
              )}

              {imageObjectUrl && (
                <div className="rounded-lg bg-[#090D16] border border-white/[0.08] p-4 flex flex-col items-center gap-2">
                  <img
                    src={imageObjectUrl}
                    alt="API Binary Image Output"
                    className="max-h-72 rounded-lg object-contain border border-white/[0.08]"
                  />
                  <span className="text-[11px] font-mono text-[#A1A1AA]">
                    Binary Image Preview (/v1/img)
                  </span>
                </div>
              )}

              {responseBody && (
                <pre className="rounded-lg bg-[#090D16] border border-white/[0.08] p-4 font-mono text-xs text-[#F4F4F5] max-h-80 overflow-auto leading-relaxed">
                  <code>{responseBody}</code>
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
