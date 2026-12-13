import { NavLink } from 'react-router-dom';
import { BookOpen, ExternalLink, Terminal } from 'lucide-react';
import { API_CATEGORIES, API_VERSION } from '../../data/apiRegistry';
import { CategoryIcon } from '../ui/CategoryIcon';

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  return (
    <div className="flex flex-col h-full bg-[#131A2A] border-r border-white/[0.08] select-none">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-white/[0.08]">
        <NavLink to="/" onClick={onNavigate} className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-[#F97316]/15 border border-[#F97316]/40 flex items-center justify-center text-[#F97316]">
            <Terminal className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-bold text-base tracking-tight text-[#F4F4F5] group-hover:text-white">
                SnyderAPI
              </span>
              <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded bg-[#F97316]/15 text-[#F97316] border border-[#F97316]/30">
                {API_VERSION}
              </span>
            </div>
            <span className="text-[11px] text-[#A1A1AA]">Public REST Docs</span>
          </div>
        </NavLink>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-6 overflow-y-auto">
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]/70">
            Pengenalan
          </p>
          <NavLink
            to="/"
            end
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#F97316]/15 text-[#F97316] border border-[#F97316]/30'
                  : 'text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.04]'
              }`
            }
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Overview</span>
          </NavLink>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]/70">
            Kategori Endpoint
          </p>

          {API_CATEGORIES.length === 0 ? (
            <div className="mx-1 rounded-lg bg-[#090D16] border border-dashed border-white/[0.1] px-3 py-2.5 text-xs text-[#A1A1AA]/70">
              Belum ada kategori terdaftar
            </div>
          ) : (
            <div className="space-y-1">
              {API_CATEGORIES.map((category) => (
                <NavLink
                  key={category.id}
                  to={`/docs/${category.slug}`}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#F97316]/15 text-[#F97316] border border-[#F97316]/30'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.04]'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <CategoryIcon name={category.iconName} className="w-4 h-4 shrink-0" />
                    <span className="truncate">{category.label}</span>
                  </span>
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#090D16] text-[#A1A1AA] border border-white/[0.06]">
                    {category.endpoints.length}
                  </span>
                </NavLink>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-white/[0.08] space-y-2.5">
        <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
          <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
          <span>No API Key • Open Access</span>
        </div>
        <a
          href="https://adamsnyder.my.id"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#090D16] border border-white/[0.08] text-xs text-[#A1A1AA] hover:text-[#F4F4F5] hover:border-white/[0.16] transition-colors"
        >
          <span>adamsnyder.my.id</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
