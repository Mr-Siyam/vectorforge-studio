import React, { useMemo, useState } from 'react';
import { Copy, Search, Trash2 } from 'lucide-react';
import { DesignAsset, StockStandard } from '../types/studio';

interface HistoryViewProps {
  assets: DesignAsset[];
  activeAssetId: string;
  onSelectAsset: (assetId: string) => void;
  onDuplicateAsset: (assetId: string) => void;
  onDeleteAsset: (assetId: string) => void;
  onStartNew: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  assets,
  activeAssetId,
  onSelectAsset,
  onDuplicateAsset,
  onDeleteAsset,
  onStartNew,
}) => {
  const [query, setQuery] = useState('');
  const [standardFilter, setStandardFilter] = useState<'All' | StockStandard>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter((item) => {
      if (standardFilter !== 'All' && item.stockStandard !== standardFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.prompt.toLowerCase().includes(q) ||
        item.seo.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [assets, query, standardFilter]);

  return (
    <section className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-slate-100">
            Design History
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
            {assets.length} saved asset{assets.length === 1 ? '' : 's'} stored locally in your browser workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles or keywords..."
              aria-label="Search saved designs"
              className="pl-9 pr-3 py-1.5 w-60 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-stone-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-600/30"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-100 dark:bg-slate-900" role="group" aria-label="Filter by stock agency">
            {(['All', 'Freepik', 'Adobe', 'Shutter'] as const).map((std) => (
              <button
                key={std}
                type="button"
                onClick={() => setStandardFilter(std)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  standardFilter === std
                    ? 'bg-stone-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
                }`}
              >
                {std}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161B22] p-12 text-center space-y-3">
          <p className="text-sm font-medium text-stone-800 dark:text-slate-200">No matching designs found.</p>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Adjust your search filter or create a new vector asset in the Studio.
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="mt-2 px-4 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-xs font-semibold transition-colors"
          >
            Create New Design
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const thumb = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(item.svg)}`;
            const isActive = item.id === activeAssetId;
            return (
              <article
                key={item.id}
                className={`group rounded-xl border bg-white dark:bg-[#161B22] overflow-hidden flex flex-col transition-colors ${
                  isActive
                    ? 'border-orange-600/70'
                    : 'border-stone-200 dark:border-slate-800 hover:border-stone-300 dark:hover:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectAsset(item.id)}
                  className="block w-full aspect-[16/10] bg-stone-50 dark:bg-slate-900 border-b border-stone-200 dark:border-slate-800 p-3 overflow-hidden"
                  aria-label={`Open ${item.name} in studio`}
                >
                  <img
                    src={thumb}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </button>

                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-slate-400 font-mono tabular-nums">
                      <span>{item.stockStandard}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.aspectRatio}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.audit.epsSafe ? 'EPS Safe' : 'Review'}</span>
                    </div>
                    <h2 className="mt-1 text-sm font-semibold text-stone-900 dark:text-slate-100 line-clamp-1">
                      {item.name}
                    </h2>
                    <p className="mt-1 text-xs text-stone-500 dark:text-slate-400 line-clamp-2">
                      {item.prompt}
                    </p>
                  </div>

                  <div className="mt-auto pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectAsset(item.id)}
                      className="text-xs font-semibold text-orange-700 dark:text-orange-400 hover:underline"
                    >
                      Open in Studio
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onDuplicateAsset(item.id)}
                        aria-label={`Duplicate ${item.name}`}
                        title="Duplicate"
                        className="p-1.5 rounded-md text-stone-400 hover:text-stone-800 dark:hover:text-slate-100 hover:bg-stone-100 dark:hover:bg-slate-800"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={assets.length <= 1}
                        onClick={() => onDeleteAsset(item.id)}
                        aria-label={`Delete ${item.name}`}
                        title="Delete"
                        className="p-1.5 rounded-md text-stone-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
