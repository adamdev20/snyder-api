import { Menu, Terminal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { API_VERSION } from '../../data/apiRegistry';

interface MobileHeaderProps {
  onOpenMenu: () => void;
}

export function MobileHeader({ onOpenMenu }: MobileHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-[#131A2A]/95 backdrop-blur border-b border-white/[0.08] lg:hidden">
      <Link to="/" className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-md bg-[#F97316]/15 border border-[#F97316]/40 flex items-center justify-center text-[#F97316]">
          <Terminal className="w-3.5 h-3.5" />
        </div>
        <span className="font-bold text-sm tracking-tight text-[#F4F4F5]">SnyderAPI</span>
        <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded bg-[#F97316]/15 text-[#F97316] border border-[#F97316]/30">
          {API_VERSION}
        </span>
      </Link>

      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Buka menu navigasi"
        className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#090D16] border border-white/[0.08] text-[#F4F4F5] hover:border-[#F97316]/50 transition-colors cursor-pointer"
      >
        <Menu className="w-4 h-4" />
      </button>
    </header>
  );
}
