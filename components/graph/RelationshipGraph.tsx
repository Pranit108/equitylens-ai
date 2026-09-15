"use client";

import { useEffect, useState } from "react";

import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  Node,
  Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import CompanyNode from "./CompanyNode";
import GraphSidebar from "./GraphSidebar";
import { readResearchCache, writeResearchCache } from "@/lib/research-cache";


interface Props {
  company: string;
}

const nodeTypes = {
  company: CompanyNode,
};

type GraphData = {
  nodes: unknown[];
  edges: unknown[];
};

export default function RelationshipGraph({ company }: Props) {
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);

  const [nodes, setNodes] = useState<Node[]>([]);
const [edges, setEdges] = useState<Edge[]>([]);
const [loading, setLoading] = useState(true);

  useEffect(() => {
  async function loadGraph() {
    try {
      setLoading(true);

      const cachedGraph = readResearchCache<GraphData>(company, "graph");
      const graphData = cachedGraph ?? await fetchGraph(company);

      if (!cachedGraph) {
        writeResearchCache(company, "graph", graphData);
      }

      const nodes: Node[] = graphData.nodes.map(
        (node: any, index: number) => ({
          id: node.id,
          position: {
            x: (index % 3) * 300,
            y: Math.floor(index / 3) * 180,
          },
          type: "company",
          data: node,
        })
      );

      const edges: Edge[] = graphData.edges.map(
        (edge: any, index: number) => ({
          id: `${edge.source}-${edge.target}-${index}`,
          source: edge.source,
          target: edge.target,
          label: edge.label,
          animated: true,
        })
      );

      setNodes(nodes);
      setEdges(edges);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  loadGraph();
}, [company]);

if (loading) {
  return (
    <div className="flex h-[700px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400">
      Generating Market Map...
    </div>
  );
}

async function fetchGraph(company: string): Promise<GraphData> {
  const res = await fetch("/api/graph", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ company }),
  });

  if (!res.ok) {
    throw new Error("Failed to generate graph.");
  }

  return res.json() as Promise<GraphData>;
}

  return (
    <div className="flex h-[700px] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
      {/* Graph */}
      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          onNodeClick={(_, node) => setSelectedNode(node)}
        >
          <MiniMap />
          <Controls />
          <Background />
        </ReactFlow>
      </div>

      {/* Sidebar */}
      <GraphSidebar node={selectedNode} />
    </div>
  );
}
