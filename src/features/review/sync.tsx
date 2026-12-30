"use client";
import { useEffect } from "react";
import { api } from "@/lib/client";
import { localDb, purge } from "@/features/lesson/local";

export function ReviewSync({ userId }: { userId: string }) {
  useEffect(() => {
    const prev = localStorage.getItem("kinetopik-user");
    if (prev && prev !== userId) {
      void purge().finally(() => localStorage.setItem("kinetopik-user", userId));
    } else {
      localStorage.setItem("kinetopik-user", userId);
    }

    async function flush() {
      if (!navigator.onLine) return;
      const inst = localDb();
      if (!inst) return;
      const pending = await inst.pendingReviews
        .where("userId")
        .equals(userId)
        .toArray();
      for (const item of pending) {
        try {
          await api(`reviews/${item.cardId}/rate`, {
            requestId: item.requestId,
            expectedVersion: item.expectedVersion,
            rating: item.rating,
          });
          if (item.id !== undefined) await inst.pendingReviews.delete(item.id);
        } catch {
          break;
        }
      }
    }

    void flush();
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
  }, [userId]);

  return null;
}
