import type { ApiProvider } from '../../types/api';

interface ProviderTabsProps {
  providers: ApiProvider[];
  activeProviderId: string;
  onSelect: (providerId: string) => void;
}

export function ProviderTabs({ providers, activeProviderId, onSelect }: ProviderTabsProps) {
  if (providers.length <= 1) return null;

  return (
    <div className="grid grid-cols-2 sm:inline-flex gap-2 p-1.5 rounded-xl bg-[#131A2A] border border-white/[0.08]">
      {providers.map((provider) => {
        const isActive = provider.id === activeProviderId;
        return (
          <button
            key={provider.id}
            type="button"
            onClick={() => onSelect(provider.id)}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              isActive
                ? 'bg-[#F97316] text-[#0B0F19] shadow-xs'
                : 'text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.04]'
            }`}
          >
            {provider.label} ({provider.engine})
          </button>
        );
      })}
    </div>
  );
}
