"use client";

import { useState } from "react";

class MiniDataLoader<K, V> {
  private queue: { key: K; resolve: (v: V) => void }[] = [];
  private scheduled = false;
  private batchFn: (keys: K[]) => Promise<V[]>;

  constructor(batchFn: (keys: K[]) => Promise<V[]>) {
    this.batchFn = batchFn;
  }

  load(key: K): Promise<V> {
    return new Promise((resolve) => {
      this.queue.push({ key, resolve });
      if (!this.scheduled) {
        this.scheduled = true;
        queueMicrotask(async () => {
          const batch = this.queue;
          this.queue = [];
          this.scheduled = false;
          const results = await this.batchFn(batch.map((b) => b.key));
          batch.forEach((b, idx) => b.resolve(results[idx]));
        });
      }
    });
  }
}

export function LiveDataLoaderDemo() {
  const [naiveQueries, setNaiveQueries] = useState<number | null>(null);
  const [batchedQueries, setBatchedQueries] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const runSimulation = async () => {
    setBusy(true);
    const posts = Array.from({ length: 100 }, (_, i) => ({
      id: i + 1,
      authorId: `a-${(i % 25) + 1}`,
    }));

    let dbCallsA = 0;
    const fakeDb = {
      findPosts: async () => {
        dbCallsA++;
        return posts;
      },
      findAuthorById: async (id: string) => {
        dbCallsA++;
        return { id, name: `Author ${id}` };
      },
    };

    const loadedPosts = await fakeDb.findPosts();
    await Promise.all(loadedPosts.map((p) => fakeDb.findAuthorById(p.authorId)));
    setNaiveQueries(dbCallsA);

    let dbCallsB = 0;
    const findPostsB = async () => {
      dbCallsB++;
      return posts;
    };
    const loader = new MiniDataLoader<string, { id: string; name: string }>(async (ids) => {
      dbCallsB++;
      const uniq = Array.from(new Set(ids));
      const map = new Map(uniq.map((id) => [id, { id, name: `Author ${id}` }]));
      return ids.map((id) => map.get(id)!);
    });

    const postsB = await findPostsB();
    await Promise.all(postsB.map((p) => loader.load(p.authorId)));
    setBatchedQueries(dbCallsB);
    setBusy(false);
  };

  return (
    <div style={{ border: "1px solid var(--border)", background: "var(--panel-bg)", padding: "16px 20px", pointerEvents: "auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ color: "var(--accent)", fontSize: 20 }}>LIVE FAKE DB QUERY COUNTER (100 POSTS)</span>
        <button
          type="button"
          onClick={runSimulation}
          disabled={busy}
          style={{
            background: "color-mix(in srgb, var(--accent) 14%, transparent)",
            border: "1px solid var(--accent)",
            color: "var(--accent)",
            fontFamily: "inherit",
            fontSize: 18,
            padding: "6px 14px",
            cursor: "pointer",
          }}
        >
          {busy ? "RUNNING..." : "RUN 100 POSTS"}
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 14, fontSize: 26 }}>
        <div style={{ border: "1px solid var(--bad)", padding: 14 }}>
          <div style={{ color: "var(--dim)", fontSize: 18 }}>WITHOUT DATALOADER</div>
          <div style={{ color: "var(--bad)", fontSize: 44, fontWeight: 700 }}>
            {naiveQueries === null ? "— queries" : `${naiveQueries} queries`}
          </div>
        </div>
        <div style={{ border: "1px solid var(--accent)", padding: 14 }}>
          <div style={{ color: "var(--dim)", fontSize: 18 }}>WITH DATALOADER</div>
          <div style={{ color: "var(--accent)", fontSize: 44, fontWeight: 700 }}>
            {batchedQueries === null ? "— queries" : `${batchedQueries} queries`}
          </div>
        </div>
      </div>
    </div>
  );
}
