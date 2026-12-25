"use client";

import React from "react";
import { Html } from "@react-three/drei";
import type { DiningTable, TableStatus } from "@/types/restroverse";

interface InteractiveTables3DProps {
  tables: DiningTable[];
  selectedTableId: string | null;
  sessionId: string;
  visible: boolean;
  onSelectTable: (id: string) => void;
}

const STATUS_COLORS: Record<TableStatus, string> = {
  available: "#22c55e",
  occupied: "#ef4444",
  reserved: "#f97316",
  selected: "#3b82f6",
  held: "#a855f7",
  cleaning: "#eab308",
  out_of_service: "#64748b",
};

export function InteractiveTables3D({
  tables,
  selectedTableId,
  sessionId,
  visible,
  onSelectTable,
}: InteractiveTables3DProps) {
  if (!visible) return null;

  return (
    <group>
      {tables.map((t) => {
        const isMineHeld = t.status === "held" && t.held_by === sessionId;
        const effectiveStatus: TableStatus =
          t.id === selectedTableId ? "selected" : isMineHeld ? "held" : t.status;
        const color = STATUS_COLORS[effectiveStatus] ?? "#64748b";
        const yBase = t.location === "Courtyard" && Math.abs(t.position[0]) < 3.5 ? 0.42 : 0.42;

        return (
          <group
            key={t.id}
            position={[t.position[0], yBase, t.position[1]]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectTable(t.id);
            }}
            onPointerOver={() => {
              if (typeof document !== "undefined") document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              if (typeof document !== "undefined") document.body.style.cursor = "auto";
            }}
          >
            {/* Status ring around table footprint */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
              <ringGeometry args={[0.85, 1.02, 28]} />
              <meshBasicMaterial color={color} transparent opacity={0.82} />
            </mesh>

            {/* Floating table badge */}
            <Html position={[0, 1.35, 0]} center distanceFactor={11}>
              <button
                type="button"
                onClick={() => onSelectTable(t.id)}
                className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-[#160e0a]/90 px-2.5 py-1 text-[11px] font-semibold text-[#faf5ec] shadow-lg backdrop-blur-sm transition-transform hover:scale-105"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span>{t.number}</span>
                <span className="text-[10px] text-[#cbb694]">({t.capacity})</span>
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
