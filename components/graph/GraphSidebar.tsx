"use client";

import type { Node } from "@xyflow/react";

type GraphNodeData = {
  type: string;
  label: string;
  subtitle: string;
};

interface Props {
  node: Node<GraphNodeData> | null;
}

export default function GraphSidebar({ node }: Props) {
  if (!node) {
    return (
      <aside className="w-80 border-l border-zinc-800 bg-zinc-950 p-6">
        <h2 className="text-lg font-semibold text-white">
          Market Map
        </h2>

        <p className="mt-3 text-zinc-400">
          Click any node to explore its relationships.
        </p>
      </aside>
    );
  }

  return (
    <aside className="w-80 border-l border-zinc-800 bg-zinc-950 p-6">

      <div className="mb-6">
        <span className="rounded bg-blue-600 px-2 py-1 text-xs font-bold uppercase">
          {node.data.type}
        </span>

        <h2 className="mt-4 text-2xl font-bold">
          {node.data.label}
        </h2>

        <p className="mt-2 text-zinc-400">
          {node.data.subtitle}
        </p>

      </div>

      <div className="space-y-6">

        <section>
          <h3 className="mb-2 text-sm font-semibold uppercase text-zinc-500">
            Description
          </h3>

          <p className="text-sm text-zinc-300">
            This node represents a relationship within the company ecosystem.
          </p>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold uppercase text-zinc-500">
            Actions
          </h3>

          <div className="space-y-2">

            <button className="w-full rounded-lg bg-blue-600 px-4 py-2 hover:bg-blue-700">
              Open Research
            </button>

            <button className="w-full rounded-lg border border-zinc-700 px-4 py-2 hover:bg-zinc-800">
              Compare
            </button>

          </div>
        </section>

      </div>

    </aside>
  );
}