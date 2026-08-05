import { useMemo, useState } from "react";
import { BookOpen, Feather } from "lucide-react";
import { useGame } from "@/hooks/useGame";
import { RuneCard, SectionTitle, StatPill } from "@/components/ar/Primitives";
import {
  JOURNAL_SECTIONS,
  entriesForSection,
  isToday,
  journalCounts,
  sortByDate,
  type JournalSection,
} from "@/lib/game/journal";
import { cn } from "@/lib/utils";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Reusable timeline — also used by the Profile "recent activity" surface. */
export function JournalTimeline({ section }: { section: JournalSection | "all" }) {
  const { journal } = useGame();
  const entries = useMemo(() => {
    const list = section === "all" ? journal.entries : entriesForSection(journal, section);
    return sortByDate(list);
  }, [journal, section]);

  if (!entries.length) {
    return (
      <RuneCard>
        <p className="text-[11px] text-muted-foreground">
          Nothing written here yet. Explore, scan and duel — the pages fill themselves.
        </p>
      </RuneCard>
    );
  }

  return (
    <ol className="relative space-y-2.5 pl-4">
      <span className="absolute top-1 bottom-1 left-[5px] w-px bg-border" aria-hidden />
      {entries.map((entry) => (
        <li key={entry.id} className="relative">
          <span
            className="absolute top-4 -left-[15px] h-2.5 w-2.5 rounded-full"
            style={{ background: "var(--gradient-gold)" }}
            aria-hidden
          />
          <RuneCard>
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-foreground">{entry.title}</p>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-[0.12em] uppercase",
                  isToday(entry.at) ? "gold-fill" : "glass-panel text-muted-foreground",
                )}
              >
                {isToday(entry.at) ? "Today" : formatDate(entry.at)}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{entry.text}</p>
            {entry.library && (
              <p className="mt-1.5 text-[10px] tracking-[0.14em] text-primary uppercase">
                {entry.library}
              </p>
            )}
          </RuneCard>
        </li>
      ))}
    </ol>
  );
}

export function JournalPanel() {
  const { journal } = useGame();
  const [section, setSection] = useState<JournalSection | "all">("all");
  const counts = useMemo(() => journalCounts(journal), [journal]);
  const active = JOURNAL_SECTIONS.find((s) => s.id === section) ?? null;

  return (
    <div className="space-y-4">
      <SectionTitle title="Explorer Journal" hint={`${journal.entries.length} entries`} />

      <RuneCard glow>
        <div className="flex items-center gap-3">
          <span
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl"
            style={{ background: "var(--gradient-gold)" }}
          >
            <Feather className="h-5 w-5 text-primary-foreground" />
          </span>
          <div className="min-w-0">
            <p className="font-display gold-text text-lg">The Adventure Diary</p>
            <p className="text-[11px] text-muted-foreground">
              {active ? active.blurb : "Everything you have done, in the order you did it."}
            </p>
          </div>
        </div>
      </RuneCard>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSection("all")}
          className={cn(
            "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95",
            section === "all" ? "gold-fill" : "glass-panel text-muted-foreground",
          )}
        >
          All
        </button>
        {JOURNAL_SECTIONS.map((s) => (
          <button
            key={s.id}
            onClick={() => setSection(s.id)}
            className={cn(
              "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95",
              section === s.id ? "gold-fill" : "glass-panel text-muted-foreground",
            )}
          >
            {s.label} ({counts[s.id] ?? 0})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatPill label="Discoveries" value={counts.discoveries ?? 0} />
        <StatPill label="Books" value={counts.books ?? 0} />
        <StatPill label="Battles" value={counts.battles ?? 0} />
        <StatPill label="Milestones" value={counts.achievements ?? 0} />
      </div>

      <SectionTitle
        title={active?.label ?? "Full Timeline"}
        hint={<BookOpen className="h-3.5 w-3.5" /> ? undefined : undefined}
      />
      <JournalTimeline section={section} />
    </div>
  );
}
