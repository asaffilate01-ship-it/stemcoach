import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { inventory, scope, perSubject } from "@/lib/subjectInventory";
import { ReviewCapacityPlanner } from "./ReviewCapacityPlanner";
export function SubjectInventory({ owner }: { owner: string }) {
  const result = useQuery({
    queryKey: ["review-inventory", owner],
    retry: false,
    staleTime: 60000,
    queryFn: async () => {
      const { data, error } = await (supabase as SupabaseClient).rpc(
        "stemcoach_review_inventory",
      );
      if (error || !Array.isArray(data)) throw Error("Unavailable");
      return inventory(data);
    },
  });
  const rows = result.data ?? inventory([]);
  const known = result.isSuccess && !result.isRefetchError;
  const target = scope.length * perSubject;
  const credited = known
    ? rows.reduce((n, r) => n + Math.min(r.eligible, perSubject), 0)
    : null;
  return (
    <>
      <section className="mb-6 space-y-3 rounded-2xl border bg-card p-5">
        <h2 className="text-lg font-bold">Subject coverage</h2>
        <p>
          {scope.length} subjects × {perSubject.toLocaleString()} ={" "}
          {target.toLocaleString()} long-term target
        </p>
        <p className="text-sm text-muted-foreground">
          Computing includes coding, AI, networks, cloud and cyber security.
          German includes visa preparation. The first million is a milestone
          within this target. Extra volume in one subject cannot fill another
          subject’s gap.
        </p>
        {known ? (
          <p role="status">
            {credited!.toLocaleString()} records meet the review, source and
            format checks within subject targets. Final curriculum sign-off is
            separate.
          </p>
        ) : (
          <p role="status">
            {result.isPending
              ? "Loading review evidence…"
              : "Review inventory unavailable. Dashes indicate unknown counts."}
          </p>
        )}
        <button
          type="button"
          className="min-h-11 font-semibold text-primary underline"
          disabled={result.isFetching}
          onClick={() => void result.refetch()}
        >
          Refresh evidence
        </button>
        <div
          tabIndex={0}
          role="region"
          aria-label="Subject coverage table"
          className="max-h-96 overflow-auto"
        >
          <table className="w-full text-right text-sm tabular-nums">
            <thead className="sticky top-0 bg-muted">
              <tr>
                {[
                  "Subject",
                  "Published",
                  "Incomplete",
                  "Review checks passed",
                  "Remaining",
                ].map((x) => (
                  <th className="p-3 first:text-left" key={x}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr className="border-b" key={r.id}>
                  <th scope="row" className="p-3 text-left capitalize">
                    {r.label}
                  </th>
                  {[r.published, r.incomplete, r.eligible, r.remaining].map(
                    (n, i) => (
                      <td key={i} className="p-3">
                        {known ? n.toLocaleString() : "—"}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <ReviewCapacityPlanner published={credited} target={target} />
    </>
  );
}
