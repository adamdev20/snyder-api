import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getCategoryBySlug, getVisibleEndpoints } from '../data/apiRegistry';
import type { ApiEndpoint } from '../types/api';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { ProviderTabs } from '../components/docs/ProviderTabs';
import { ProviderStatusBar } from '../components/docs/ProviderStatusBar';
import { EndpointCard } from '../components/docs/EndpointCard';
import { ApiTesterModal } from '../components/docs/ApiTesterModal';

export function CategoryDocsPage() {
  const { category: categorySlug } = useParams<{ category: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [testingEndpoint, setTestingEndpoint] = useState<ApiEndpoint | null>(null);

  const category = useMemo(() => getCategoryBySlug(categorySlug), [categorySlug]);

  if (!category) {
    return (
      <div className="rounded-xl bg-[#131A2A] border border-white/[0.08] p-6 sm:p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#F4F4F5]">Kategori Tidak Ditemukan</h1>
        <p className="text-sm text-[#A1A1AA]">
          Kategori dokumentasi <code className="text-[#FDBA74]">{categorySlug}</code> belum
          terdaftar di registry SnyderAPI.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[#F97316] text-[#0B0F19] font-semibold px-4 py-2 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Overview</span>
        </Link>
      </div>
    );
  }

  const hasProviders = category.providers.length > 0;
  const queryProvider = searchParams.get('provider');
  const activeProvider = hasProviders
    ? category.providers.find((p) => p.id === queryProvider) || category.providers[0]
    : undefined;

  const visibleEndpoints = getVisibleEndpoints(category, activeProvider?.id);

  const handleSelectProvider = (providerId: string) => {
    setSearchParams({ provider: providerId });
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2.5">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#F97316]/10 border border-[#F97316]/30 text-[#F97316] text-xs font-mono">
          <CategoryIcon name={category.iconName} className="w-3.5 h-3.5" />
          <span>/docs/{category.slug}</span>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F4F5]">
            {category.label}
          </h1>
          <span className="text-xs font-mono text-[#A1A1AA]">
            Menampilkan {visibleEndpoints.length} endpoint
          </span>
        </div>

        <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
          {category.description}
        </p>
      </header>

      {hasProviders && activeProvider && (
        <div className="space-y-3">
          <ProviderTabs
            providers={category.providers}
            activeProviderId={activeProvider.id}
            onSelect={handleSelectProvider}
          />
          <ProviderStatusBar provider={activeProvider} />
        </div>
      )}

      {visibleEndpoints.length === 0 ? (
        <div className="rounded-xl bg-[#131A2A] border border-dashed border-white/[0.14] p-6 text-center text-sm text-[#A1A1AA]">
          Belum ada endpoint dalam kategori ini.
        </div>
      ) : (
        <section className="space-y-4">
          {visibleEndpoints.map((endpoint) => (
            <EndpointCard
              key={endpoint.id}
              category={category}
              endpoint={endpoint}
              provider={activeProvider}
              onTest={(ep) => setTestingEndpoint(ep)}
            />
          ))}
        </section>
      )}

      <ApiTesterModal
        category={category}
        endpoint={testingEndpoint}
        provider={activeProvider}
        onClose={() => setTestingEndpoint(null)}
      />
    </div>
  );
}
