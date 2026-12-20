"use client";

export type PresenterSyncMessage =
  | {
      type: "stage-state";
      slideId: string;
      stepIndex: number;
      showDeep: boolean;
      ts: number;
    }
  | {
      type: "request-state";
      ts: number;
    }
  | {
      type: "prompter-cmd";
      action: "next" | "prev" | "first" | "last" | "toggle-deep" | "goto";
      slideId?: string;
      stepIndex?: number;
      ts: number;
    };

const CHANNEL_NAME = "complexities_presenter_sync_v1";
const FALLBACK_STORAGE_KEY = "complexities_presenter_msg_v1";

export function createPresenterChannel(
  onMessage: (msg: PresenterSyncMessage) => void
): {
  send: (msg: PresenterSyncMessage) => void;
  close: () => void;
} {
  let bc: BroadcastChannel | null = null;

  if (typeof window !== "undefined" && "BroadcastChannel" in window) {
    try {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (ev: MessageEvent<PresenterSyncMessage>) => {
        if (ev.data && typeof ev.data.type === "string") {
          onMessage(ev.data);
        }
      };
    } catch {
      bc = null;
    }
  }

  const onStorage = (ev: StorageEvent) => {
    if (ev.key !== FALLBACK_STORAGE_KEY || !ev.newValue) return;
    try {
      const parsed = JSON.parse(ev.newValue) as PresenterSyncMessage;
      if (parsed && typeof parsed.type === "string") {
        onMessage(parsed);
      }
    } catch {
      // ignore malformed storage payload
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }

  return {
    send: (msg: PresenterSyncMessage) => {
      if (bc) {
        try {
          bc.postMessage(msg);
        } catch {
          // ignore closed channel
        }
      } else if (typeof window !== "undefined") {
        try {
          localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(msg));
        } catch {
          // ignore quota errors
        }
      }
    },
    close: () => {
      if (bc) {
        try {
          bc.close();
        } catch {
          // ignore
        }
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", onStorage);
      }
    },
  };
}
