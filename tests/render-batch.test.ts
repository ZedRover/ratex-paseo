import assert from "node:assert/strict";
import { test } from "node:test";
import { enqueueFormulaRender } from "../shared/render-batch.ts";
import { RENDER_BATCH_LIMIT } from "../shared/ratex.ts";

test("formulas enqueued in one turn share a batch, and the overflow is a second call", async () => {
  const calls: number[] = [];
  const send = async (input: { items: { latex: string }[] }) => {
    calls.push(input.items.length);
    return {
      results: input.items.map((item) => ({ ok: false as const, error: item.latex })),
    };
  };
  const pending = [
    enqueueFormulaRender(send, { latex: "a", displayMode: false }),
    enqueueFormulaRender(send, { latex: "b", displayMode: true, color: "#fff" }),
    ...Array.from({ length: RENDER_BATCH_LIMIT }, (_, index) =>
      enqueueFormulaRender(send, { latex: `c${index}`, displayMode: false }),
    ),
  ];
  const results = await Promise.all(pending);
  assert.equal(results.length, RENDER_BATCH_LIMIT + 2);
  assert.equal(results[0]?.ok, false);
  if (results[0]?.ok) throw new Error("expected the failure result");
  assert.equal(results[0].error, "a");
  assert.deepEqual(calls, [RENDER_BATCH_LIMIT, 2]);
});
