"use client";
import { useMemo, useEffect } from "react";
import Filters, { FilterState } from "./Filters";
import AssignmentCard from "./AssignmentCard";
import { useUrlFilterState } from "@/lib/useUrlFilterState";
import { recordPageView } from "@/lib/track-client";

export type A = { id: number; program: string | null; company: string; role: string; round: string | null; link: string | null };

const DEFAULT_STATE: FilterState = { program: "All", company: "All", role: [], round: [], topic: "All", q: "" };

export default function AssignmentsView({ initial }: { initial: A[] }) {
  const [state, setState] = useUrlFilterState(DEFAULT_STATE);

  const filterData = useMemo(
    () => initial.map(x => ({ program: x.program || "", company: x.company, role: x.role })),
    [initial]
  );

  const filtered = useMemo(() => {
    const qL = state.q.trim().toLowerCase();
    const roleSet = new Set(state.role.map(r => r.trim()));
    return initial.filter(x =>
      (state.program === "All" || (x.program || "").toLowerCase() === state.program.toLowerCase()) &&
      (state.company === "All" || x.company.trim() === state.company.trim()) &&
      (roleSet.size === 0 || roleSet.has(x.role.trim())) &&
      (!qL || `${x.company} ${x.role}`.toLowerCase().includes(qL))
    );
  }, [initial, state]);

  // Visit = the tab was opened. Searches are logged separately below.
  useEffect(() => { recordPageView("/assignments"); }, []);

  // Logged only when exactly one role is selected (multi-role browsing would
  // inflate the Tracking page's "searched" counts).
  const singleRole = state.role.length === 1 ? state.role[0] : null;
  useEffect(() => {
    if (state.company !== "All" && singleRole !== null) {
      fetch("/api/track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          company: state.company, role: singleRole,
          program: state.program === "All" ? null : state.program,
          path: "/assignments",
        }),
      }).catch(() => {});
    }
  }, [state.company, singleRole, state.program]);

  return (
    <div className="space-y-8">
      <section>
        <span className="font-mono text-[11px] uppercase tracking-widest text-mute">Take-home tasks</span>
        <h1 className="mt-1 font-display text-4xl leading-tight sm:text-5xl">
          Assignments,<br /><span className="text-mute">by company and role.</span>
        </h1>
      </section>

      <Filters data={filterData} state={state} setState={setState} showRound={false} />

      <section>
        <div className="mb-3 font-mono text-sm text-mute">
          {filtered.length.toLocaleString()} assignment{filtered.length === 1 ? "" : "s"}
        </div>
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-edge bg-panel p-10 text-center text-mute">
            Nothing matches these filters yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((a, i) => <AssignmentCard key={a.id} a={a} index={i} />)}
          </div>
        )}
      </section>
    </div>
  );
}
