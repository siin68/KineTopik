import Dexie, { type Table } from "dexie";

export type OfflineLesson = {
  slug: string;
  userId: string;
  title: string;
  body: unknown;
  senses: unknown[];
  savedAt: number;
};

export type PendingReview = {
  id?: number;
  userId: string;
  cardId: string;
  expectedVersion: number;
  rating: number;
  requestId: string;
  createdAt: number;
};

class LocalDb extends Dexie {
  lessons!: Table<OfflineLesson, string>;
  pendingReviews!: Table<PendingReview, number>;

  constructor() {
    super("kinetopik_local_v1");
    this.version(1).stores({
      lessons: "slug, userId, savedAt",
      pendingReviews: "++id, userId, cardId, createdAt",
    });
  }
}

let dbInstance: LocalDb | null = null;
export function localDb() {
  if (typeof window === "undefined") return null;
  dbInstance ??= new LocalDb();
  return dbInstance;
}

export async function purge() {
  const inst = localDb();
  if (!inst) return;
  await Promise.all([inst.lessons.clear(), inst.pendingReviews.clear()]);
}
