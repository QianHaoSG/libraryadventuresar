import { useMemo, useState } from "react";
import { Filter, Search, Sparkles, X } from "lucide-react";
import { useLibrary } from "@/hooks/useLibrary";
import { KnowledgeCardView } from "@/components/cards/KnowledgeCardView";
import { Meter, RuneCard, SectionTitle } from "@/components/ar/Primitives";
import { CARD_TYPES, RARITY_ORDER, type KnowledgeCard } from "@/lib/knowledgeCards";
import { allPackProgress } from "@/lib/cardPacks";
import {
  DEFAULT_FILTER,
  allDomains,
  allLibraries,
  allSets,
  collectionStats,
  filterCards,
  sortCards,
  type CollectionFilter,
  type CollectionSort,
} from "@/lib/game/collection";
import { cn } from "@/lib/utils";

const SORTS: { id: CollectionSort; label: string }[] = [
  { id: "rarity", label: "Rarity" },
  { id: "power", label: "Power" },
  { id: "level", label: "Level" },
  { id: "recent", label: "Newest" },
  { id: "name", label: "A–Z" },
];

function Chip({
  active,
  children,
  onClick,
}: {
  active?: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-all active:scale-95",
        active ? "gold-fill" : "glass-panel text-muted-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function CollectionPanel() {
  const { collection } = useLibrary();
  const [filter, setFilter] = useState<CollectionFilter>(DEFAULT_FILTER);
  const [sort, setSort] = useState<CollectionSort>("rarity");
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState<KnowledgeCard | null>(null);

  const stats = useMemo(() => collectionStats(collection), [collection]);
  const packs = useMemo(() => allPackProgress(collection), [collection]);
  const visible = useMemo(
    () => sortCards(filterCards(collection, filter), sort),
    [collection, filter, sort],
  );

  const set = (patch: Partial<CollectionFilter>) => setFilter((f) => ({ ...f, ...patch }));

  return (
    <div className="space-y-4">
      <SectionTitle
        title="Knowledge Collection"
        hint={`${stats.owned}/${stats.total} discovered`}
      />

      <RuneCard glow>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-display gold-text text-2xl">{stats.completion}%</p>
            <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              Codex completion
            </p>
          </div>
          {stats.strongest && (
            <div className="min-w-0 text-right">
              <p className="truncate text-xs font-semibold">{stats.strongest.cardName}</p>
              <p className="text-[10px] text-muted-foreground">Strongest card</p>
            </div>
          )}
        </div>
        <div className="mt-3">
          <Meter value={stats.completion} />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {RARITY_ORDER.map((r) => (
            <span
              key={r}
              className="glass-panel rounded-full px-2.5 py-1 text-[10px] text-muted-foreground"
            >
              {r} {stats.byRarity[r].owned}/{stats.byRarity[r].total}
            </span>
          ))}
        </div>
      </RuneCard>

      {/* Search + sort */}
      <div className="space-y-2">
        <div className="glass-panel flex items-center gap-2 rounded-2xl px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={filter.search}
            onChange={(e) => set({ search: e.target.value })}
            placeholder="Search cards, genres, sets…"
            aria-label="Search collection"
            className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            onClick={() => setShowFilters((v) => !v)}
            aria-label="Toggle filters"
            className={cn("shrink-0 rounded-full p-1.5", showFilters ? "gold-fill" : "text-muted-foreground")}
          >
            <Filter className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SORTS.map((s) => (
            <Chip key={s.id} active={sort === s.id} onClick={() => setSort(s.id)}>
              {s.label}
            </Chip>
          ))}
          <Chip active={filter.ownedOnly} onClick={() => set({ ownedOnly: !filter.ownedOnly })}>
            Owned only
          </Chip>
        </div>

        {showFilters && (
          <div className="animate-rise-in space-y-2">
            <div className="flex flex-wrap gap-1.5">
              <Chip active={filter.rarity === "All"} onClick={() => set({ rarity: "All" })}>
                All rarities
              </Chip>
              {RARITY_ORDER.map((r) => (
                <Chip key={r} active={filter.rarity === r} onClick={() => set({ rarity: r })}>
                  {r}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Chip active={filter.domain === "All"} onClick={() => set({ domain: "All" })}>
                All domains
              </Chip>
              {allDomains().map((d) => (
                <Chip key={d} active={filter.domain === d} onClick={() => set({ domain: d })}>
                  {d}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Chip active={filter.ownership === "all"} onClick={() => set({ ownership: "all" })}>
                All cards
              </Chip>
              <Chip active={filter.ownership === "owned"} onClick={() => set({ ownership: "owned" })}>
                Owned
              </Chip>
              <Chip
                active={filter.ownership === "missing"}
                onClick={() => set({ ownership: "missing" })}
              >
                Missing
              </Chip>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Chip active={filter.cardType === "All"} onClick={() => set({ cardType: "All" })}>
                All types
              </Chip>
              {CARD_TYPES.map((t) => (
                <Chip key={t} active={filter.cardType === t} onClick={() => set({ cardType: t })}>
                  {t}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Chip active={filter.set === "All"} onClick={() => set({ set: "All" })}>
                All packs
              </Chip>
              {allSets().map((cs) => (
                <Chip key={cs} active={filter.set === cs} onClick={() => set({ set: cs })}>
                  {cs}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Chip active={filter.library === "All"} onClick={() => set({ library: "All" })}>
                All libraries
              </Chip>
              {allLibraries().map((l) => (
                <Chip key={l} active={filter.library === l} onClick={() => set({ library: l })}>
                  {l}
                </Chip>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Grid */}
      {visible.length === 0 ? (
        <RuneCard>
          <p className="text-sm text-muted-foreground">
            No cards match this filter yet. Scan books and clear quests to grow your codex.
          </p>
        </RuneCard>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((card) => (
            <KnowledgeCardView key={card.cardId} card={card} compact onClick={setSelected} />
          ))}
        </div>
      )}

      {/* Library packs */}
      <SectionTitle title="Library Packs" hint={`${packs.length} packs`} />
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {packs.map((p) => (
          <RuneCard key={p.pack.packId} glow={p.completion === 100}>
            <button
              className="w-full text-left"
              onClick={() => set({ set: p.pack.packName, library: "All" })}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-sm font-semibold uppercase">{p.pack.packName}</p>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {p.owned} / {p.total} collected
                </span>
              </div>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                {p.pack.libraryName} · {p.pack.theme} · {p.missing} missing · {p.duplicates}{" "}
                duplicates
              </p>
              <div className="mt-2 space-y-1.5">
                {RARITY_ORDER.filter((r) => r !== "Legendary").map((r) => (
                  <div key={r} className="flex items-center gap-2">
                    <span className="w-16 shrink-0 text-[10px] text-muted-foreground">{r}</span>
                    <div className="min-w-0 flex-1">
                      <Meter value={p.byRarity[r].owned} max={Math.max(1, p.byRarity[r].total)} />
                    </div>
                    <span className="w-8 shrink-0 text-right text-[10px] text-muted-foreground tabular-nums">
                      {p.byRarity[r].owned}/{p.byRarity[r].total}
                    </span>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <span className="w-16 shrink-0 text-[10px] text-muted-foreground">Guardian</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase",
                      p.guardianOwned ? "gold-fill" : "glass-panel text-muted-foreground",
                    )}
                  >
                    {p.guardianOwned ? p.pack.guardianName : "Locked"}
                  </span>
                </div>
              </div>
            </button>
          </RuneCard>
        ))}
      </div>

      {/* Set progress */}
      <SectionTitle title="Collection Sets" />
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {stats.bySet.map((s) => (
          <RuneCard key={s.set} glow={s.owned === s.total}>
            <div className="flex items-center justify-between gap-3">
              <p className="truncate text-sm font-semibold">{s.set}</p>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {s.owned}/{s.total}
              </span>
            </div>
            <div className="mt-2">
              <Meter value={s.owned} max={s.total} />
            </div>
          </RuneCard>
        ))}
      </div>

      {/* Detail overlay */}
      {selected && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-background/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-label={selected.cardName}
          onClick={() => setSelected(null)}
        >
          <div
            className="animate-rise-in w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="glass-strong relative rounded-3xl p-4">
              <button
                onClick={() => setSelected(null)}
                aria-label="Close card"
                className="absolute top-3 right-3 rounded-full p-1.5 text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
              <div
                className="grid h-28 w-full place-items-center rounded-2xl"
                style={{ background: selected.artwork.gradient }}
              >
                <Sparkles className="h-8 w-8 text-primary-foreground" />
              </div>
              <h3 className="font-display gold-text mt-3 text-xl">{selected.cardName}</h3>
              <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                {selected.rarity} · {selected.domain} · {selected.genre}
              </p>
              <p className="mt-2 text-sm italic text-muted-foreground">{selected.lore}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                <div className="glass-panel rounded-xl px-3 py-2">
                  <p className="text-muted-foreground">Knowledge Power</p>
                  <p className="gold-text text-sm font-bold">{selected.knowledgePower}</p>
                </div>
                <div className="glass-panel rounded-xl px-3 py-2">
                  <p className="text-muted-foreground">Card Level</p>
                  <p className="text-sm font-bold">
                    Lv {selected.cardLevel} · x{selected.duplicateCount + 1}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-primary">
                {selected.passiveAbility.name} — {selected.passiveAbility.detail}
              </p>
              <p className="mt-2 text-[10px] text-muted-foreground">
                {selected.cardCode} · {selected.cardType} · {selected.collectionSet} · Found at{" "}
                {selected.libraryOrigin}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
