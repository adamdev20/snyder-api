import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="rounded-xl bg-[#131A2A] border border-white/[0.08] p-8 text-center space-y-4">
      <span className="inline-block font-mono text-xs px-2.5 py-1 rounded bg-[#F97316]/15 text-[#F97316] border border-[#F97316]/30">
        404 Not Found
      </span>
      <h1 className="text-2xl font-bold text-[#F4F4F5]">Halaman Tidak Ditemukan</h1>
      <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
        Rute dokumentasi yang kamu tuju tidak tersedia. Silakan kembali ke halaman utama untuk
        melihat daftar kategori API.
      </p>
      <div className="pt-2">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-[#0B0F19] font-semibold px-4 py-2 text-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Overview</span>
        </Link>
      </div>
    </div>
  );
}
