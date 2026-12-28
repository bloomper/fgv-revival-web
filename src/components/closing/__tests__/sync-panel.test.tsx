import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { plannedOperations, SYNC_POLL_MS, SyncPanel } from "@/components/closing/sync-panel.client";

const actions = vi.hoisted(() => ({ startSyncAction: vi.fn(), syncRunAction: vi.fn(), syncFinishedAction: vi.fn() }));
const track = vi.hoisted(() => vi.fn());
const refresh = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/app/(app)/revivals/[id]/closing/actions.server", () => actions);
vi.mock("@/hooks/use-action-feedback", () => ({ useActionFeedback: () => (result: { ok: boolean }) => result.ok }));
vi.mock("@bloomper/fgv-web-ui/shell/track", () => ({ track }));

const run = (status: "RUNNING" | "DONE" | "FAILED", done: number, failed = 0) => ({
  id: "run-1",
  status,
  startedBy: { id: "p1", displayName: "Dana Directeur" },
  startedAt: "2026-10-23T10:00:00Z",
  finishedAt: status === "RUNNING" ? null : "2026-10-23T10:01:00Z",
  total: 3,
  done,
  failed,
  failures: failed
    ? [
        {
          participant: { id: "1", displayName: "Anna Andersson" },
          operation: "TASK" as const,
          reason: "REFUSED",
        },
      ]
    : [],
});

const preview = (lastRun: ReturnType<typeof run> | null = null) => ({
  revivalId: "1",
  hash: "abc",
  spexregisterRevivalExists: false,
  participants: [
    {
      participant: { id: "1", displayName: "Anna Andersson", position: { id: "T-ENS", name: "Ensemble" } },
      operations: [
        { operation: "PARTICIPATION" as const, detail: null, exists: true },
        { operation: "TASK" as const, detail: "Ensemble", exists: false },
      ],
    },
  ],
  excluded: [{ id: "2", displayName: "Disa Deltagare" }],
  membershipYear: null,
  performances: null as { premiere: string | null; venues: string[]; performances: number; exists: boolean } | null,
  payment: null as { year: number; participants: number; exists: boolean } | null,
  lastRun,
});

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("plannedOperations", () => {
  it("counts what does not exist, and creating the revival when Spexregister lacks it", () => {
    expect(plannedOperations(preview())).toBe(2);
    expect(plannedOperations({ ...preview(), spexregisterRevivalExists: true })).toBe(1);
  });

  it("counts the payment request in Medlemskap until it has been made", () => {
    expect(
      plannedOperations({
        ...preview(),
        spexregisterRevivalExists: true,
        payment: { year: 2028, participants: 3, exists: false },
      })
    ).toBe(2);
    expect(
      plannedOperations({
        ...preview(),
        spexregisterRevivalExists: true,
        payment: { year: 2028, participants: 3, exists: true },
      })
    ).toBe(1);
  });
});

describe("plannedOperations and Spexipedia", () => {
  it("counts the revival's performances on Spexipedia's page until they have been written", () => {
    const performances = { premiere: "2028-04-14", venues: ["Lisebergsteatern"], performances: 3, exists: false };

    expect(plannedOperations({ ...preview(), spexregisterRevivalExists: true, performances })).toBe(2);
    expect(
      plannedOperations({
        ...preview(),
        spexregisterRevivalExists: true,
        performances: { ...performances, exists: true },
      })
    ).toBe(1);
  });
});

describe("SyncPanel", () => {
  it("shows what is already there, who is left out, and starts with the preview's hash", async () => {
    actions.startSyncAction.mockResolvedValue({ ok: true, data: run("RUNNING", 0) });
    render(
      <SyncPanel
        revivalId="1"
        preview={preview()}
        canSync
      />
    );

    expect(screen.getByText(/operation\.PARTICIPATION.*exists/)).toBeInTheDocument();
    expect(screen.getByText("operation.TASK: Ensemble")).toBeInTheDocument();
    expect(screen.getByText("Disa Deltagare")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "start" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "start" }));

    await waitFor(() => expect(actions.startSyncAction).toHaveBeenCalledWith({ revivalId: "1", previewHash: "abc" }));
    expect(track).toHaveBeenCalledWith("sync-start", { participants: 1 });
    expect(await screen.findByTestId("sync-run")).toHaveTextContent("runStatus.RUNNING");
  });

  it("says whether the memberships have been asked for in Medlemskap", () => {
    const { rerender } = render(
      <SyncPanel
        revivalId="1"
        preview={{ ...preview(), payment: { year: 2028, participants: 3, exists: false } }}
        canSync
      />
    );

    expect(screen.getByTestId("sync-payment")).toHaveTextContent("paymentPlanned");

    rerender(
      <SyncPanel
        revivalId="1"
        preview={{ ...preview(), payment: { year: 2028, participants: 3, exists: true } }}
        canSync
      />
    );
    expect(screen.getByTestId("sync-payment")).toHaveTextContent("paymentRequested");
  });

  it("says what Spexipedia's page of the revival gets, or that it has it", () => {
    const performances = {
      premiere: "2028-04-14",
      venues: ["Lisebergsteatern", "Stenhammarsalen"],
      performances: 3,
      exists: false,
    };
    const { rerender } = render(
      <SyncPanel
        revivalId="1"
        preview={{ ...preview(), performances }}
        canSync
      />
    );

    expect(screen.getByTestId("sync-performances")).toHaveTextContent("performancesPlanned");

    rerender(
      <SyncPanel
        revivalId="1"
        preview={{ ...preview(), performances: { ...performances, exists: true } }}
        canSync
      />
    );
    expect(screen.getByTestId("sync-performances")).toHaveTextContent("performancesWritten");
  });

  it("polls a running run until it ends, then refreshes", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    actions.syncRunAction
      .mockResolvedValueOnce({
        ok: true,
        data: run("RUNNING", 1),
      })
      .mockResolvedValueOnce({ ok: true, data: run("FAILED", 2, 1) });
    render(
      <SyncPanel
        revivalId="1"
        preview={preview(run("RUNNING", 0))}
        canSync
      />
    );

    expect(screen.getByRole("button", { name: "start" })).toBeDisabled();
    await act(async () => vi.advanceTimersByTimeAsync(SYNC_POLL_MS));
    await act(async () => vi.advanceTimersByTimeAsync(SYNC_POLL_MS));

    expect(actions.syncRunAction).toHaveBeenCalledWith({ id: "run-1" });
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(actions.syncFinishedAction).toHaveBeenCalledWith("1");
    expect(screen.getByTestId("sync-run")).toHaveTextContent("Anna Andersson: operation.TASK – REFUSED");
    expect(screen.getByRole("button", { name: "resume" })).toBeEnabled();
  });

  it("offers no start without canSync", () => {
    render(
      <SyncPanel
        revivalId="1"
        preview={preview()}
        canSync={false}
      />
    );

    expect(screen.queryByRole("button", { name: "start" })).not.toBeInTheDocument();
  });
});
