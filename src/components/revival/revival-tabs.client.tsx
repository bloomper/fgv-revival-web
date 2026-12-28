"use client";

import { type ReactNode, useEffect, useRef } from "react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import {
  BookOpen,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  Flag,
  FolderOpen,
  LayoutDashboard,
  ListChecks,
  type LucideIcon,
  Mail,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { ScrollArrows } from "@bloomper/fgv-web-ui/shell/scroll-arrows";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { cn } from "@bloomper/fgv-web-ui/utils";

export interface RevivalWork {
  openEntries: number;
  overdueEntries: number;
  openRequiredItems: number;
  overdueChecklistItems: number;
}

function WorkCount({ open, overdue, label }: { open: number; overdue: number; label: string }) {
  return (
    <span
      className="flex items-center gap-1"
      title={label}
    >
      <span className="sr-only">{label}</span>
      <Badge
        variant="secondary"
        aria-hidden
      >
        {open}
      </Badge>
      {overdue > 0 && (
        <Badge
          variant="destructive"
          aria-hidden
        >
          {overdue}
        </Badge>
      )}
    </span>
  );
}

interface Tab {
  segment: string | null;
  title: string;
  icon: LucideIcon;
  count?: ReactNode;
}

/**
 * The sections of a revival as links styled as tabs, one per route, so each section keeps its own URL. The active tab
 * follows the first segment below the revival, which also keeps it lit on a meeting or a checklist.
 */
export function RevivalTabs({
  revivalId,
  work,
  canReadBudget = false,
  canReadParticipants = false,
  canReadStaffing = false,
  canReadMailings = false,
  canReadMaterials = false,
  closingProminent = false,
}: {
  revivalId: string;
  work: RevivalWork | null;
  /** Only those who may read the budget see its tab. */
  canReadBudget?: boolean;
  /** Only the directeurs, the steering group and super admins see the participants. */
  canReadParticipants?: boolean;
  /** Staffing and mailings: super admins, directeurs and the steering group. */
  canReadStaffing?: boolean;
  canReadMailings?: boolean;
  /** Materials and inventory: super admins, directeurs and the steering group. */
  canReadMaterials?: boolean;
  /** From CLOSING onwards the Closing tab, always last, is marked so it stands out. */
  closingProminent?: boolean;
}) {
  const t = useTranslations("Revival");
  const segment = useSelectedLayoutSegment();

  const tabs: Tab[] = [
    { segment: null, title: t("overview"), icon: LayoutDashboard },
    { segment: "members", title: t("members"), icon: Users },
    { segment: "events", title: t("events"), icon: CalendarDays },
    { segment: "meetings", title: t("meetings"), icon: CalendarCheck },
    {
      segment: "log",
      title: t("log"),
      icon: ListChecks,
      count: work && (
        <WorkCount
          open={work.openEntries}
          overdue={work.overdueEntries}
          label={t("openOverdue", {
            open: work.openEntries,
            overdue: work.overdueEntries,
          })}
        />
      ),
    },
    {
      segment: "checklists",
      title: t("checklists"),
      icon: ClipboardCheck,
      count: work && (
        <WorkCount
          open={work.openRequiredItems}
          overdue={work.overdueChecklistItems}
          label={t("requirementsOverdue", {
            open: work.openRequiredItems,
            overdue: work.overdueChecklistItems,
          })}
        />
      ),
    },
    { segment: "guide", title: t("guide"), icon: BookOpen },
    ...(canReadBudget ? [{ segment: "budget", title: t("budget"), icon: Wallet }] : []),
    ...(canReadParticipants ? [{ segment: "participants", title: t("participants"), icon: UserRound }] : []),
    ...(canReadStaffing ? [{ segment: "staffing", title: t("staffing"), icon: CalendarClock }] : []),
    ...(canReadMailings ? [{ segment: "mailings", title: t("mailings"), icon: Mail }] : []),
    ...(canReadMaterials ? [{ segment: "materials", title: t("materials"), icon: FolderOpen }] : []),
    {
      segment: "closing",
      title: t("closing"),
      icon: Flag,
      count: closingProminent && (
        <span
          className="bg-primary size-2 rounded-full"
          title={t("closingNow")}
          aria-hidden
        />
      ),
    },
  ];

  const scroller = useRef<HTMLDivElement>(null);

  // Bring the active tab into view, so a section far to the right is not hidden on a narrow screen.
  useEffect(() => {
    scroller.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [segment]);

  return (
    <nav
      aria-label={t("sections")}
      className="relative -mx-4 md:mx-0 print:hidden"
    >
      <ScrollArrows row={scroller} />
      <div
        ref={scroller}
        className="scroll-px-10 [scrollbar-width:none] overflow-x-auto overflow-y-hidden px-4 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {/* Relative, so the counts' absolute sr-only labels stay inside the scroller instead of widening the page */}
        <ul className="relative flex min-w-max gap-1 border-b">
          {tabs.map((tab) => {
            const active = tab.segment === segment;
            return (
              <li key={tab.segment ?? ""}>
                <Link
                  href={tab.segment ? `/revivals/${revivalId}/${tab.segment}` : `/revivals/${revivalId}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "-mb-px flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors [&_svg]:size-4",
                    active
                      ? "border-primary text-foreground"
                      : "text-muted-foreground hover:border-border hover:text-foreground border-transparent"
                  )}
                >
                  <tab.icon />
                  {tab.title}
                  {tab.count}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
