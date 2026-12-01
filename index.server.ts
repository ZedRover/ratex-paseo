import type { PluginServerContext } from "@getpaseo/plugin/server";
import { renderLatex, renderLatexBatch } from "./server/render";
import { renderLatexBatchRpc, renderLatexRpc } from "./shared/ratex";

export default function contribute(server: PluginServerContext) {
  server.handle(renderLatexRpc, renderLatex);
  server.handle(renderLatexBatchRpc, renderLatexBatch);
  return () => {};
}
