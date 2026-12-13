import { Link } from 'react-router-dom';
import { ArrowRight, FolderPlus, KeyRound, Layers, ShieldCheck } from 'lucide-react';
import { API_CATEGORIES, API_VERSION } from '../data/apiRegistry';
import { BaseUrlBox } from '../components/overview/BaseUrlBox';
import { ResponseFormatCard } from '../components/overview/ResponseFormatCard';
import { CategoryIcon } from '../components/ui/CategoryIcon';

export function OverviewPage() {
  const totalEndpoints = API_CATEGORIES.reduce((acc, c) => acc + c.endpoints.length, 0);

  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <section className="space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F97316]/10 border border-[#F97316]/30 text-[#F97316] text-xs font-mono font-medium">
          <span>SnyderAPI {API_VERSION}</span>
          <span>•</span>
          <span>Public Open REST API</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F4F5]">
          Dokumentasi & Portal REST API
        </h1>

        <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-2xl">
          Portal dokumentasi REST API publik untuk ekosistem{' '}
          <span className="text-[#F4F4F5] font-medium">adamsnyder.my.id</span>. Dirancang ringan,
          bebas digunakan tanpa API key, dan tanpa autentikasi login.
        </p>

        {/* Quick Feature Pills */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="flex items-center gap-2.5 rounded-lg bg-[#131A2A] border border-white/[0.08] px-3.5 py-2.5 text-xs text-[#A1A1AA]">
            <KeyRound className="w-4 h-4 text-[#F97316] shrink-0" />
            <span>Tanpa API Key & Tanpa Login</span>
          </div>
          <div className="flex items-center gap-2.5 rounded-lg bg-[#131A2A] border border-white/[0.08] px-3.5 py-2.5 text-xs text-[#A1A1AA]">
            <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
            <span>CORS Enabled untuk Browser</span>
          </div>
          <div className="flex items-center gap-2.5 rounded-lg bg-[#131A2A] border border-white/[0.08] px-3.5 py-2.5 text-xs text-[#A1A1AA]">
            <Layers className="w-4 h-4 text-[#3B82F6] shrink-0" />
            <span>{totalEndpoints} Endpoint Terdaftar</span>
          </div>
        </div>
      </section>

      {/* Base URL Box */}
      <BaseUrlBox />

      {/* Category Navigation Cards or Clean Empty State */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#F4F4F5]">Kategori API</h2>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Daftar grup endpoint akan otomatis tampil di sini setelah ditambahkan ke registry.
          </p>
        </div>

        {API_CATEGORIES.length === 0 ? (
          <div className="rounded-xl bg-[#131A2A] border border-dashed border-white/[0.14] p-6 sm:p-8 text-center space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#F97316]/15 border border-[#F97316]/30 text-[#F97316] flex items-center justify-center mx-auto">
              <FolderPlus className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-[#F4F4F5]">
              Belum Ada Endpoint yang Didaftarkan
            </h3>
            <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-md mx-auto leading-relaxed">
              Registry saat ini bersih (0 endpoint). Buka file{' '}
              <code className="text-[#FDBA74] bg-[#090D16] px-1.5 py-0.5 rounded">
                src/data/apiRegistry.ts
              </code>{' '}
              untuk menambahkan kategori dan endpoint baru dari awal.
            </p>
          </div>
        ) : (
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
                      : `/docs/${category.slug}`}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-[#F97316] group-hover:translate-x-0.5 transition-transform">
                    <span>Buka Docs</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Response Format Examples */}
      <ResponseFormatCard />
    </div>
  );
}
