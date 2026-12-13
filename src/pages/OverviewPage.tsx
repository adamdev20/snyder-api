import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, CheckCircle2, KeyRound, Layers, ShieldCheck } from 'lucide-react';
import { API_CATEGORIES, API_ORIGIN, API_VERSION } from '../data/apiRegistry';
import { BaseUrlBox } from '../components/overview/BaseUrlBox';
import { ResponseFormatCard } from '../components/overview/ResponseFormatCard';
import { CategoryIcon } from '../components/ui/CategoryIcon';

export function OverviewPage() {
  const [pingStatus, setPingStatus] = useState<'idle' | 'loading' | 'online' | 'error'>('idle');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [activeUpstream, setActiveUpstream] = useState<string | null>(null);

  const totalEndpoints = API_CATEGORIES.reduce((acc, c) => acc + c.endpoints.length, 0);

  const handleCheckHealth = async () => {
    setPingStatus('loading');
    const start = performance.now();
    try {
      const res = await fetch(`${API_ORIGIN}/health`);
      const elapsed = Math.round(performance.now() - start);
      setLatencyMs(elapsed);
      if (res.ok) {
        const body = (await res.json()) as { data?: { upstream?: string } };
        setActiveUpstream(body?.data?.upstream || null);
        setPingStatus('online');
      } else {
        setPingStatus('error');
      }
    } catch {
      setLatencyMs(null);
      setPingStatus('error');
    }
  };

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F97316]/10 border border-[#F97316]/30 text-[#F97316] text-xs font-mono font-medium">
          <span>SnyderAPI {API_VERSION}</span>
          <span>•</span>
          <span>Modular Samehadaku REST API</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F4F5]">
          Dokumentasi & Portal REST API
        </h1>

        <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-2xl">
          REST API modular untuk fetch katalog anime Samehadaku yang dirancang siap pakai dengan{' '}
          <span className="text-[#F4F4F5] font-medium">stream.adamsnyder.my.id</span>. Domain
          sumber dapat diganti kapan saja melalui environment variable tanpa mengubah kode scraper.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="flex items-center gap-2.5 rounded-lg bg-[#131A2A] border border-white/[0.08] px-3.5 py-2.5 text-xs text-[#A1A1AA]">
            <KeyRound className="w-4 h-4 text-[#F97316] shrink-0" />
            <span>Tanpa API Key & Tanpa Login</span>
          </div>
          <div className="flex items-center gap-2.5 rounded-lg bg-[#131A2A] border border-white/[0.08] px-3.5 py-2.5 text-xs text-[#A1A1AA]">
            <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
            <span>CORS Ready (stream.adamsnyder.my.id)</span>
          </div>
          <div className="flex items-center gap-2.5 rounded-lg bg-[#131A2A] border border-white/[0.08] px-3.5 py-2.5 text-xs text-[#A1A1AA]">
            <Layers className="w-4 h-4 text-[#3B82F6] shrink-0" />
            <span>{totalEndpoints} Endpoint Aktif</span>
          </div>
        </div>
      </section>

      <BaseUrlBox />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#131A2A] border border-white/[0.08] px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <Activity className="w-4 h-4 text-[#F97316] shrink-0" />
          <span className="text-[#A1A1AA]">Status Server & Upstream:</span>
          {pingStatus === 'idle' && (
            <span className="font-mono text-xs text-[#F4F4F5]">Klik Ping untuk cek (/health)</span>
          )}
          {pingStatus === 'loading' && (
            <span className="font-mono text-xs text-[#FDBA74]">Mengecek koneksi...</span>
          )}
          {pingStatus === 'online' && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#10B981]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Online ({latencyMs} ms){activeUpstream ? ` • ${activeUpstream}` : ''}
            </span>
          )}
          {pingStatus === 'error' && (
            <span className="font-mono text-xs text-rose-400">
              Gagal menjangkau server (/health)
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleCheckHealth}
          disabled={pingStatus === 'loading'}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#090D16] hover:bg-white/[0.06] border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-[#F4F4F5] transition-colors cursor-pointer disabled:opacity-50"
        >
          <span>Ping Server</span>
        </button>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#F4F4F5]">Eksplorasi Kategori API</h2>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Pilih grup layanan di bawah untuk melihat daftar endpoint, parameter, dan tester
            interaktif.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {API_CATEGORIES.map((category) => (
            <Link
              key={category.id}
              to={`/docs/${category.slug}`}
              className="group rounded-xl bg-[#131A2A] border border-white/[0.08] border-l-[3px] border-l-[#F97316] p-5 hover:bg-[#172033] transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-[#F97316]">
                    <CategoryIcon name={category.iconName} className="w-4 h-4" />
                    <span className="font-semibold text-base text-[#F4F4F5] group-hover:text-white">
                      {category.label}
                    </span>
                  </div>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#090D16] text-[#A1A1AA] border border-white/[0.08]">
                    {category.endpoints.length} endpoints
                  </span>
                </div>

                <p className="text-sm text-[#A1A1AA] leading-relaxed">{category.description}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-xs">
                <span className="font-mono text-[#A1A1AA]">
                  {category.providers.length > 0
                    ? category.providers.map((p) => `${p.label} (${p.engine})`).join(' • ')
                    : 'Global Utility Endpoints'}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#F97316] group-hover:translate-x-0.5 transition-transform">
                  <span>Buka Docs</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <ResponseFormatCard />
    </div>
  );
}
