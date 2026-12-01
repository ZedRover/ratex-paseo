import type { PluginClientContext } from "@getpaseo/plugin/client";
import { FormulaPanel, FormulaScreen, RatexSidebarItem } from "./client/formula";
import { RatexMessage } from "./client/message";
import type { z } from "zod";
import { hasCompleteMath } from "./shared/math";
import { ratexMessageSchema } from "./shared/ratex";

function transformMath({ item }: { item: { text: string } }) {
  if (!hasCompleteMath(item.text)) return undefined;
  // Typed against the renderer's schema: a payload change breaks the build, not the UI.
  const data: z.infer<typeof ratexMessageSchema> = { text: item.text };
  return {
    items: [
      {
        type: "plugin" as const,
        kind: "ratex-message",
        version: 1,
        data,
      },
    ],
  };
}

export default function contribute(client: PluginClientContext) {
  client.addTimelineTransformer({
    id: "ratex-assistant-math",
    query: { itemType: "assistant_message" },
    transform: transformMath,
  });
  client.addTimelineTransformer({
    id: "ratex-user-math",
    query: { itemType: "user_message" },
    transform: transformMath,
  });
  client.addTimelineRenderer({
    kind: "ratex-message",
    version: 1,
    schema: ratexMessageSchema,
    Component: RatexMessage,
  });
  // Screen id matches the old sidebar item so saved /plugin/.../ratex links keep opening it.
  client.addScreen({ id: "ratex", title: "RaTeX", Component: FormulaScreen });
  client.addSidebarHeaderItem({ id: "ratex", title: "RaTeX", Component: RatexSidebarItem });
  client.addWorkspacePanel({
    id: "ratex",
    title: "RaTeX formula",
    icon: "Sigma",
    locations: ["workspace", "explorer"],
    Component: FormulaPanel,
  });
  client.addCommandCenterItem({
    id: "open-ratex",
    title: "Open RaTeX formula",
    icon: "Sigma",
    context: "workspace",
    onSelect({ openPanel }) {
      openPanel("ratex");
    },
  });
  client.addCommandCenterItem({
    id: "open-ratex-surface",
    title: "Open RaTeX",
    icon: "Sigma",
    context: "global",
    onSelect({ openScreen }) {
      openScreen({ screenId: "ratex" });
    },
  });
  return () => {};
}
