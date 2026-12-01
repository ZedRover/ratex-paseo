import type { RpcOutput } from "@getpaseo/plugin";
import { RENDER_BATCH_LIMIT, renderLatexRpc } from "./ratex.ts";

export type FormulaRenderRequest = {
  latex: string;
  displayMode: boolean;
  color?: string;
};

export type FormulaRenderResult = RpcOutput<typeof renderLatexRpc>;

type BatchSender = (input: { items: FormulaRenderRequest[] }) => Promise<{ results: FormulaRenderResult[] }>;

type Waiter = {
  item: FormulaRenderRequest;
  resolve: (result: FormulaRenderResult) => void;
  reject: (error: unknown) => void;
};

let queue: Waiter[] = [];
let scheduled = false;
let sendBatch: BatchSender | null = null;

/** Formulas mounted in one commit share a round trip. */
export function enqueueFormulaRender(
  send: BatchSender,
  item: FormulaRenderRequest,
): Promise<FormulaRenderResult> {
  sendBatch = send;
  return new Promise((resolve, reject) => {
    queue.push({ item, resolve, reject });
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(flushQueue);
  });
}

function flushQueue() {
  scheduled = false;
  const send = sendBatch;
  const waiters = queue.splice(0, queue.length);
  if (!send) {
    for (const waiter of waiters) waiter.reject(new Error("RaTeX render is unavailable"));
    return;
  }
  void deliver(send, waiters);
}

async function deliver(send: BatchSender, waiters: Waiter[]) {
  for (let offset = 0; offset < waiters.length; offset += RENDER_BATCH_LIMIT) {
    const chunk = waiters.slice(offset, offset + RENDER_BATCH_LIMIT);
    try {
      const output = await send({ items: chunk.map((waiter) => waiter.item) });
      chunk.forEach((waiter, index) => {
        const result = output.results[index];
        if (result) waiter.resolve(result);
        else waiter.reject(new Error("RaTeX batch omitted a formula result"));
      });
    } catch (error) {
      for (const waiter of chunk) waiter.reject(error);
    }
  }
}
