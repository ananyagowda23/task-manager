import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { syncApi } from '../../lib/syncService';
import {
  AI_RADAR_CATEGORIES,
  type AiRadarCategory,
  type AiRadarItem,
} from '../../types/study';

interface AiRadarSectionProps {
  items: AiRadarItem[];
  lastUpdatedAt: string | null;
  onAddUserItem: (input: {
    headline: string;
    summary: string;
    source: string;
    url: string;
    category: AiRadarCategory;
    publishedAt?: string;
  }) => void;
  onRemoveItem: (id: string) => void;
}

const CATEGORY_COLORS: Record<AiRadarCategory, { bg: string; border: string; color: string }> = {
  Models: { bg: '#FCEAF4', border: '#EBC0D8', color: '#842A5B' },
  Tools: { bg: '#EEF5FD', border: '#C2D5EE', color: '#244C79' },
  Research: { bg: '#F4F1FD', border: '#CFC5EE', color: '#4B3A84' },
  Industry: { bg: '#FFF7E6', border: '#ECD2A0', color: '#704E18' },
  'Developer Skills': { bg: '#EFF6E5', border: '#C2D5A5', color: '#3B5820' },
};

const FEED_TOPICS = [
  'OpenAI, Google, Anthropic & Meta updates',
  'Newly released AI models & benchmarks',
  'AI tools, frameworks & MCP releases',
  'Emerging developer skills worth learning',
  'Interesting AI projects & papers',
] as const;

function formatPublishedDate(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return dt.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function AiRadarSection({
  items,
  lastUpdatedAt,
  onAddUserItem,
  onRemoveItem,
}: AiRadarSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<AiRadarCategory | 'All'>('All');
  const [showAddForm, setShowAddForm] = useState(false);

  const [headline, setHeadline] = useState('');
  const [summary, setSummary] = useState('');
  const [source, setSource] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<AiRadarCategory>('Models');

  const [liveItems, setLiveItems] = useState<AiRadarItem[]>([]);
  const [liveSources, setLiveSources] = useState<string[]>([]);
  const [liveUpdatedAt, setLiveUpdatedAt] = useState<string | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  const loadLiveNews = useCallback(async (forceRefresh = false) => {
    setLiveLoading(true);
    setLiveError(null);
    try {
      const res = await syncApi.getLiveTechNews(18, forceRefresh);
      setLiveItems(
        res.items.map((item) => ({
          id: item.id,
          headline: item.headline,
          summary: item.summary,
          source: item.source,
          url: item.url,
          publishedAt: item.published_at,
          category: item.category,
          isUserSaved: false,
        })),
      );
      setLiveSources(res.sources);
      setLiveUpdatedAt(res.updated_at);
    } catch {
      setLiveError('Could not load live updates right now. Select Retry to try again.');
    } finally {
      setLiveLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLiveNews(false);
  }, [loadLiveNews]);

  const combinedItems = [...items, ...liveItems.filter((li) => !items.some((u) => u.url === li.url))];
  const effectiveUpdatedAt = liveUpdatedAt ?? lastUpdatedAt;

  const filteredItems =
    selectedCategory === 'All'
      ? combinedItems
      : combinedItems.filter((item) => item.category === selectedCategory);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!headline.trim() || !url.trim()) return;
    onAddUserItem({ headline, summary, source, url, category });
    setHeadline('');
    setSummary('');
    setSource('');
    setUrl('');
    setShowAddForm(false);
  };

  return (
    <motion.section
      id="study-ai-radar"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="room-card glass-sky rounded-[26px] border border-white/78 p-5 sm:p-6 space-y-4 font-soft"
      aria-label="AI Radar news and updates"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#3B5E86]">
              <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#5A8FD1]" />
              AI &amp; Tech Radar · Live
            </span>
            <span className="rounded-full bg-white/85 border border-[#D4E1F2] px-2.5 py-[2px] text-[11.5px] font-semibold text-[#556B84]">
              {liveLoading
                ? 'Refreshing feed…'
                : effectiveUpdatedAt
                  ? `Updated: ${formatPublishedDate(effectiveUpdatedAt)}`
                  : 'Not synced yet'}
            </span>
          </div>
          <h2 className="font-serif-editorial m-0 text-[32px] font-bold text-[#141414] leading-tight">
            What’s new in AI &amp; tech
          </h2>
          <p className="m-0 text-[13.5px] text-[#435366] max-w-[68ch]">
            {liveSources.length > 0
              ? `Real-time headlines from ${liveSources.join(', ')}.`
              : 'Live updates from OpenAI News, TechCrunch AI, The Verge AI, and Hacker News.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadLiveNews(true)}
            disabled={liveLoading}
            className="rounded-full bg-white/75 hover:bg-white border border-[#C6DAEE] px-3.5 py-2 text-[12.5px] font-bold text-[#244C79] cursor-pointer transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {liveLoading ? 'Refreshing…' : 'Refresh feed'}
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="rounded-full bg-[#141414] hover:bg-[#3A5F8A] text-white border-0 px-4 py-2 text-[12.5px] font-bold cursor-pointer transition-colors whitespace-nowrap"
          >
            {showAddForm ? 'Close form' : '+ Save link'}
          </button>
        </div>
      </div>

      {/* Category filters */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter AI Radar category">
        {(['All', ...AI_RADAR_CATEGORIES] as const).map((cat) => {
          const active = selectedCategory === cat;
          const colors = cat === 'All' ? null : CATEGORY_COLORS[cat];
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              aria-pressed={active}
              className="rounded-full px-3 py-1 text-[12px] font-bold border cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? (colors ? colors.border : '#141414') : '#FFFFFF',
                borderColor: colors ? colors.border : '#D5DFE9',
                color: active ? (colors ? '#141414' : '#FFFFFF') : (colors ? colors.color : '#4F6072'),
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Optional Save Real Article Form */}
      <AnimatePresence initial={false}>
        {showAddForm && (
          <motion.form
            onSubmit={handleSave}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="rounded-[18px] bg-white border border-[#D4E1F2] p-4 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Headline of real article / announcement"
                  className="rounded-[12px] border border-[#D6E1EE] bg-[#FCFDFF] px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#5A8FD1]"
                />
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://original-source-link..."
                  className="rounded-[12px] border border-[#D6E1EE] bg-[#FCFDFF] px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#5A8FD1]"
                />
                <input
                  type="text"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="Source (e.g. Official blog, paper, docs)"
                  className="rounded-[12px] border border-[#D6E1EE] bg-[#FCFDFF] px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#5A8FD1]"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AiRadarCategory)}
                  className="rounded-[12px] border border-[#D6E1EE] bg-[#FCFDFF] px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#5A8FD1]"
                >
                  {AI_RADAR_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Short summary in your own words (optional)..."
                className="w-full rounded-[12px] border border-[#D6E1EE] bg-[#FCFDFF] px-3 py-2 text-[13px] font-semibold text-[#141414] resize-none focus:outline-none focus:border-[#5A8FD1]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-full bg-[#F2F5F9] border-0 px-4 py-1.5 text-[12px] font-bold text-[#4B5E73] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#3B6BA6] hover:bg-[#2E5588] border-0 px-4 py-1.5 text-[12px] font-bold text-white cursor-pointer"
                >
                  Save to AI Radar
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Inline Retry Notice if backend feed temporarily unreachable */}
      {liveError && (
        <div className="rounded-[16px] bg-white/70 border border-[#E6C5D5] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px] font-medium text-[#5A2940]">
          <span>{liveError}</span>
          <button
            type="button"
            onClick={() => void loadLiveNews(true)}
            className="rounded-full bg-[#141414] text-white border-0 px-3 py-1 text-[11.5px] font-bold cursor-pointer"
          >
            Retry feed
          </button>
        </div>
      )}

      {/* Graceful Empty State OR Live / Saved Items Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-[20px] bg-white/65 border border-dashed border-[#BED2EB] p-6 sm:p-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-12 h-12 rounded-[16px] bg-[#EAF2FD] border border-[#C5DAF3] flex items-center justify-center shrink-0">
              <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#3B6BA6" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx={12} cy={12} r={2} />
                <path d="M16.24 7.76a6 6 0 0 1 0 8.49" />
                <path d="M7.76 16.24a6 6 0 0 1 0-8.49" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                <path d="M4.93 19.07a10 10 0 0 1 0-14.14" />
              </svg>
            </div>
            <div>
              <h3 className="font-serif-editorial m-0 text-[25px] font-bold text-[#1D3552]">
                {liveLoading
                  ? 'Loading live AI & tech updates…'
                  : combinedItems.length === 0
                    ? 'No updates loaded yet'
                    : `No items in "${selectedCategory}" right now`}
              </h3>
              <p className="m-0 mt-0.5 text-[13.5px] text-[#536478]">
                {liveLoading
                  ? 'Fetching real headlines from public AI & tech feeds.'
                  : combinedItems.length === 0
                    ? 'Select Refresh feed above (first wake on Render Free can take ~30s), or bookmark a link manually.'
                    : 'Switch categories or save a real article link into this category.'}
              </p>
            </div>
          </div>

          {combinedItems.length === 0 && !liveLoading && (
            <div className="flex flex-wrap gap-2 pt-1">
              {FEED_TOPICS.map((line) => (
                <span
                  key={line}
                  className="rounded-full bg-[#F4F8FD] border border-[#D4E2F3] px-3 py-1 text-[12px] font-semibold text-[#3C5675]"
                >
                  ✦ {line}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredItems.map((item) => {
            const cat = CATEGORY_COLORS[item.category];
            return (
              <article
                key={item.id}
                className="rounded-[20px] bg-white/72 border border-white/85 p-4 flex flex-col justify-between gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_14px_rgba(32,58,92,0.06)]"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold border"
                        style={{ backgroundColor: cat.bg, borderColor: cat.border, color: cat.color }}
                      >
                        {item.category}
                      </span>
                      <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#5B728C]">
                        {item.isUserSaved ? 'Saved' : 'Live'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[#6F7E90]">
                      <span>{formatPublishedDate(item.publishedAt)}</span>
                      {item.isUserSaved && (
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.headline}`}
                          className="bg-transparent border-0 text-[#8A97A8] hover:text-[#8A2B63] cursor-pointer text-[14px]"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="m-0 text-[16px] font-bold text-[#141414] leading-snug">
                    {item.headline}
                  </h3>
                  {item.summary && (
                    <p className="m-0 text-[13px] text-[#53606E] leading-relaxed">
                      {item.summary}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-[#EFF3F8] flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-semibold text-[#5E6E80] truncate">{item.source}</span>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#2B5D93] hover:text-[#8A2B63] whitespace-nowrap"
                  >
                    Read source →
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
