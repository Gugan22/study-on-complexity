"use client";

import React, { useEffect, useState } from "react";

type Row = {
  snippet: string;
  before: string;
  after: string;
  worthIt: string;
};

const STORAGE_KEY = "pc_deck_scorecard_v1";

const DEFAULT_ROWS: Row[] = [
  { snippet: "A", before: "", after: "", worthIt: "" },
  { snippet: "B", before: "", after: "", worthIt: "" },
  { snippet: "C", before: "", after: "", worthIt: "" },
  { snippet: "D", before: "", after: "", worthIt: "" },
];

export function ScorecardTable() {
  const [rows, setRows] = useState<Row[]>(DEFAULT_ROWS);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setRows(JSON.parse(saved));
      }
    } catch {
      // ignore invalid storage
    }
  }, []);

  const updateCell = (idx: number, field: keyof Row, val: string) => {
    const next = rows.map((r, i) => (i === idx ? { ...r, [field]: val } : r));
    setRows(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const computeSpeedup = (before: string, after: string): string => {
    const b = parseFloat(before);
    const a = parseFloat(after);
    if (!Number.isFinite(b) || !Number.isFinite(a) || a <= 0) return "—";
    return `${(b / a).toFixed(1)}×`;
  };

  return (
    <div className="term-table-frame" style={{ pointerEvents: "auto" }}>
      <div className="term-table-bar">
        <span>SCORE CARD // PERSISTED IN LOCALSTORAGE</span>
        <span>LIVE SPEEDUP</span>
      </div>
      <table className="term-table">
        <thead>
          <tr>
            <th>Snippet</th>
            <th>Before (ms)</th>
            <th>After (ms)</th>
            <th>Speedup</th>
            <th>Worth it?</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={row.snippet}>
              <td style={{ color: "var(--accent)", fontWeight: 700 }}>{row.snippet}</td>
              <td>
                <input
                  value={row.before}
                  onChange={(e) => updateCell(idx, "before", e.target.value)}
                  placeholder="e.g. 420"
                  style={inputStyle}
                />
              </td>
              <td>
                <input
                  value={row.after}
                  onChange={(e) => updateCell(idx, "after", e.target.value)}
                  placeholder="e.g. 4.2"
                  style={inputStyle}
                />
              </td>
              <td style={{ color: "var(--accent)", fontWeight: 700 }}>
                {computeSpeedup(row.before, row.after)}
              </td>
              <td>
                <input
                  value={row.worthIt}
                  onChange={(e) => updateCell(idx, "worthIt", e.target.value)}
                  placeholder="yes / no"
                  style={inputStyle}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "rgba(255,255,255,0.03)",
  border: "1px solid var(--border)",
  color: "var(--fg-strong)",
  fontFamily: "inherit",
  fontSize: 15,
  padding: "6px 10px",
  outline: "none",
};
