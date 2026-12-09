import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown, ExternalLink, MousePointer2 } from "lucide-react";
import type { IpoRow } from "@/lib/ipo-types";
import { cn } from "@/lib/utils";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";

type SortKey =
  | "name"
  | "open"
  | "close"
  | "listing"
  | "sizeCr"
  | "gmpPercent"
  | "weakestSubscription"
  | "sharesRequired";

type Props = {
  rows: IpoRow[];
  /** IST "now", null until hydrated */
  nowIst: Date | null;
};

const COLUMNS: Array<{ key: SortKey; label: string; align?: "right" }> = [
  { key: "name", label: "IPO" },
  { key: "open", label: "Open" },
  { key: "close", label: "Close" },
  { key: "listing", label: "Listing", align: "right" },
  { key: "sizeCr", label: "Size (₹ Cr)", align: "right" },
  { key: "gmpPercent", label: "GMP (%)", align: "right" },
  { key: "weakestSubscription", label: "Weakest sub.", align: "right" },
  { key: "sharesRequired", label: "Shares required", align: "right" },
];

function fmtDate(value: string | null) {
  if (!value) return "—";
  const [y, m, d] = value.split("-");
  const month = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d))).toLocaleString("en-GB", {
    month: "short",
    timeZone: "UTC",
  });
  return `${d} ${month}`;
}

const ROW_TINTS: Record<string, string> = {
  Retail: "bg-cat-retail/35",
  SHNI: "bg-cat-shni/35",
  BHNI: "bg-cat-bhni/35",
  NII: "bg-cat-nii/35",
};

function catRowTint(category: string) {
  return ROW_TINTS[category];
}

function fmtNum(value: number | null, digits = 2) {
  return value === null || !Number.isFinite(value) ? "—" : value.toFixed(digits);
}

function fmtAmount(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

export const CATEGORY_STYLES: Record<string, string> = {
  Retail: "bg-cat-retail text-cat-retail-foreground",
  SHNI: "bg-cat-shni text-cat-shni-foreground",
  BHNI: "bg-cat-bhni text-cat-bhni-foreground",
  NII: "bg-cat-nii text-cat-nii-foreground",
};

export function IpoTable({ rows, nowIst }: Props) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "close", dir: 1 });

  const sorted = useMemo(() => {
    const value = (row: IpoRow): string | number | null => {
      return row[sort.key] as string | number | null;
    };
    return [...rows].sort((a, b) => {
      const av = value(a);
      const bv = value(b);
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * sort.dir;
      return String(av).localeCompare(String(bv)) * sort.dir;
    });
  }, [rows, sort, nowIst]);

  const toggle = (key: SortKey) =>
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 1 ? -1 : 1 } : { key, dir: 1 }));

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full min-w-[860px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border bg-surface-muted/70">
            {COLUMNS.map((col) => {
              const active = sort.key === col.key;
              const Icon = !active ? ChevronsUpDown : sort.dir === 1 ? ArrowUp : ArrowDown;
              return (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    "px-4 py-3 text-xs font-medium tracking-wide text-muted-foreground uppercase",
                    col.align === "right" ? "text-right" : "text-left",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggle(col.key)}
                    className={cn(
                      "inline-flex items-center gap-1.5 transition-colors hover:text-foreground",
                      active && "text-foreground",
                    )}
                  >
                    {col.align === "right" ? null : <span>{col.label}</span>}
                    <Icon className="h-3.5 w-3.5 opacity-60" aria-hidden />
                    {col.align === "right" ? <span>{col.label}</span> : null}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => {
            const isOpen =
              nowIst &&
              row.open &&
              row.close &&
              nowIst.toISOString().slice(0, 10) >= row.open &&
              nowIst.toISOString().slice(0, 10) <= row.close;

            return (
              <tr
                key={`${row.board}-${row.id}`}
                className={cn(
                  "border-b border-border/70 last:border-0",
                  row.board === "sme" && row.gmpPercent === 0 && isOpen
                    ? "bg-red-500/5"
                    : row.weakestCategory
                      ? catRowTint(row.weakestCategory)
                      : undefined,
                )}
              >
                <td className="max-w-[280px] px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        "shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
                        row.board === "sme"
                          ? "bg-accent/15 text-accent-foreground"
                          : "bg-primary/10 text-primary",
                      )}
                    >
                      {row.board === "sme" ? "SME" : "MB"}
                    </span>
                    <div className="truncate">
                      <a
                        href={row.detailUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-foreground hover:text-accent"
                      >
                        {row.name}
                      </a>
                    </div>
                    <ExternalLink
                      className="h-3 w-3 shrink-0 text-muted-foreground ml-1"
                      aria-hidden
                    />
                  </div>
                </td>
                <td className="num px-4 py-3 text-muted-foreground">{fmtDate(row.open)}</td>
                <td className="num px-4 py-3 font-medium">{fmtDate(row.close)}</td>
                <td className="num px-4 py-3 text-right text-muted-foreground">
                  {fmtDate(row.listing)}
                </td>
                <td className="num px-4 py-3 text-right">
                  {row.sizeCr === null ? "—" : row.sizeCr.toLocaleString("en-IN")}
                </td>
                <td
                  className={cn(
                    "num px-4 py-3 text-right font-medium",
                    row.gmpPercent !== null && row.gmpPercent > 0 && "text-positive",
                    row.gmpPercent !== null && row.gmpPercent < 0 && "text-negative",
                  )}
                >
                  {row.gmpPercent === null ? "—" : `${row.gmpPercent}%`}
                </td>
                <td className="num px-4 py-3 text-right">
                  {row.weakestSubscription === null ? (
                    "—"
                  ) : isOpen && row.subscriptions && Object.keys(row.subscriptions).length > 0 ? (
                    <HoverCard openDelay={200} closeDelay={100}>
                      <HoverCardTrigger asChild>
                        <button
                          type="button"
                          className="hover:text-accent cursor-pointer text-right inline-flex items-center justify-end"
                        >
                          {fmtNum(row.weakestSubscription)}x
                          <span
                            className={cn(
                              "ml-2 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
                              (row.weakestCategory && CATEGORY_STYLES[row.weakestCategory]) ??
                                "bg-muted text-muted-foreground",
                            )}
                          >
                            {row.weakestCategory}
                          </span>
                        </button>
                      </HoverCardTrigger>
                      <HoverCardContent className="w-40 px-3 py-2 text-left shadow-xl">
                        <div className="flex flex-col gap-1.5">
                          {Object.entries(row.subscriptions).map(([cat, val]) => (
                            <div key={cat} className="flex justify-between items-center text-xs">
                              <span className="text-muted-foreground font-medium">{cat}</span>
                              <span className="font-semibold">{fmtNum(val)}x</span>
                            </div>
                          ))}
                          <a
                            href={row.subscriptionUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 pt-1.5 border-t border-border text-[10px] text-accent hover:underline text-center block"
                          >
                            View details on Chittorgarh
                          </a>
                        </div>
                      </HoverCardContent>
                    </HoverCard>
                  ) : (
                    <a
                      href={row.subscriptionUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-accent"
                    >
                      {fmtNum(row.weakestSubscription)}x
                      <span
                        className={cn(
                          "ml-2 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
                          (row.weakestCategory && CATEGORY_STYLES[row.weakestCategory]) ??
                            "bg-muted text-muted-foreground",
                        )}
                      >
                        {row.weakestCategory}
                      </span>
                    </a>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {row.sharesRequired ? (
                    <HoverCard openDelay={200} closeDelay={100}>
                      <HoverCardTrigger asChild>
                        <button
                          type="button"
                          aria-label="Hover to view shares required"
                          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                        >
                          <MousePointer2 className="h-3.5 w-3.5" aria-hidden />
                          <span>Hover</span>
                        </button>
                      </HoverCardTrigger>
                      <HoverCardContent className="w-64 px-3 py-2.5 text-left shadow-xl">
                        <p className="mb-2 text-xs font-semibold">Shares required</p>
                        <div className="flex flex-col gap-2">
                          {[
                            ["Retail", row.sharesRequired.retail],
                            ["sHNI", row.sharesRequired.shni],
                            ["bHNI", row.sharesRequired.bhni],
                          ].map(([label, entry]) => (
                            <div
                              key={label as string}
                              className="flex items-center justify-between gap-3 text-xs"
                            >
                              <span className="font-medium text-muted-foreground">
                                {label as string}
                              </span>
                              <span className="text-right font-semibold">
                                {(
                                  entry as { shares: number; amount: number }
                                ).shares.toLocaleString("en-IN")}{" "}
                                shares{" "}
                                <span className="font-normal text-muted-foreground">
                                  ({fmtAmount((entry as { shares: number; amount: number }).amount)}
                                  )
                                </span>
                              </span>
                            </div>
                          ))}
                        </div>
                      </HoverCardContent>
                    </HoverCard>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
