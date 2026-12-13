import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Sidebar } from './Sidebar';

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function MobileDrawer({ open, onClose }: MobileDrawerProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      {/* Overlay */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
      />

      {/* Drawer Panel */}
      <div className="fixed inset-y-0 left-0 w-72 max-w-[82vw] z-10 flex flex-col shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup menu"
          className="absolute top-4 right-3 z-20 p-1.5 rounded-lg bg-[#090D16] border border-white/[0.08] text-[#A1A1AA] hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        <Sidebar onNavigate={onClose} />
      </div>
    </div>
  );
}
