import { CopyButton } from '../ui/CopyButton';

const SUCCESS_SAMPLE = `{
  "status": "success",
  "creator": "Adam Snyder",
  "message": "",
  "data": {
    "title": "Contoh judul",
    "slug": "contoh-slug"
  },
  "pagination": null
}`;

const ERROR_SAMPLE = `{
  "status": "error",
  "creator": "Adam Snyder",
  "message": "Server tidak menghasilkan URL player yang valid",
  "data": null,
  "pagination": null,
  "error": {
    "code": "UNSUPPORTED_SERVER",
    "message": "Server tidak menghasilkan URL player yang valid"
  }
}`;

export function ResponseFormatCard() {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-[#F4F4F5]">Standar Format Response</h2>
        <p className="text-sm text-[#A1A1AA] mt-1">
          Seluruh endpoint data mengembalikan JSON konsisten (kecuali{' '}
          <code className="text-[#FDBA74] bg-[#090D16] px-1.5 py-0.5 rounded text-xs">
            /v1/img
          </code>{' '}
          yang mengembalikan file gambar biner).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-[#131A2A] border border-white/[0.08] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.08]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              <span className="text-xs font-mono font-semibold text-[#10B981]">
                200 OK • Success
              </span>
            </div>
            <CopyButton text={SUCCESS_SAMPLE} variant="subtle" />
          </div>
          <pre className="p-4 bg-[#090D16] text-xs font-mono text-[#F4F4F5] overflow-x-auto leading-relaxed flex-1">
            <code>{SUCCESS_SAMPLE}</code>
          </pre>
        </div>

        <div className="rounded-xl bg-[#131A2A] border border-white/[0.08] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.08]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span className="text-xs font-mono font-semibold text-rose-400">
                4xx / 5xx • Error
              </span>
            </div>
            <CopyButton text={ERROR_SAMPLE} variant="subtle" />
          </div>
          <pre className="p-4 bg-[#090D16] text-xs font-mono text-[#F4F4F5] overflow-x-auto leading-relaxed flex-1">
            <code>{ERROR_SAMPLE}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
