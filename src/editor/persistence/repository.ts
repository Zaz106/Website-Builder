import type { ProjectDocument } from "@/core/project";

export type ProjectSummary = { id: string; name: string; updatedAt: string };

/**
 * Where projects live. The editor only talks to this interface, so swapping IndexedDB for a
 * hosted backend later doesn't touch any UI code.
 */
export interface ProjectRepository {
  list(): Promise<ProjectSummary[]>;
  /** Raw stored data; run it through migrateProject before use */
  load(id: string): Promise<unknown | null>;
  save(project: ProjectDocument): Promise<void>;
  remove(id: string): Promise<void>;
  getCurrentId(): Promise<string | null>;
  setCurrentId(id: string): Promise<void>;
  /** Called when a project is saved in another tab (the preview listens to this) */
  subscribe(listener: (id: string) => void): () => void;
}

const PREFIX = "luxe:project:";
const INDEX_KEY = "luxe:projects";
const CURRENT_KEY = "luxe:current-project";
export const LEGACY_KEY = "luxe-builder-state";

const CHANNEL = "luxe:projects";

export const projectStorageKey = (id: string) => `${PREFIX}${id}`;

function readIndex(): ProjectSummary[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(INDEX_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const summary = (p: ProjectDocument): ProjectSummary => ({
  id: p.id,
  name: p.name,
  updatedAt: p.updatedAt,
});

/** Tells other tabs a project changed. */
function broadcaster() {
  let channel: BroadcastChannel | null | undefined;
  return {
    post: (id: string) => {
      channel ??= typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANNEL);
      channel?.postMessage({ type: "saved", id });
    },
    subscribe: (listener: (id: string) => void) => {
      if (typeof BroadcastChannel === "undefined") return () => {};
      const own = new BroadcastChannel(CHANNEL);
      own.onmessage = (e: MessageEvent<{ type: string; id: string }>) => {
        if (e.data?.type === "saved" && typeof e.data.id === "string") listener(e.data.id);
      };
      return () => own.close();
    },
  };
}

/** Fallback when IndexedDB isn't available. Limited to ~5 MB by the browser. */
export class LocalStorageRepository implements ProjectRepository {
  private events = broadcaster();

  async list() {
    return readIndex();
  }

  async load(id: string) {
    const raw = localStorage.getItem(projectStorageKey(id));
    if (!raw) return null;
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }

  async save(project: ProjectDocument) {
    localStorage.setItem(projectStorageKey(project.id), JSON.stringify(project));
    const index = readIndex().filter((p) => p.id !== project.id);
    index.unshift(summary(project));
    localStorage.setItem(INDEX_KEY, JSON.stringify(index));
    this.events.post(project.id);
  }

  async remove(id: string) {
    localStorage.removeItem(projectStorageKey(id));
    localStorage.setItem(INDEX_KEY, JSON.stringify(readIndex().filter((p) => p.id !== id)));
  }

  async getCurrentId() {
    return localStorage.getItem(CURRENT_KEY);
  }

  async setCurrentId(id: string) {
    localStorage.setItem(CURRENT_KEY, id);
  }

  subscribe(listener: (id: string) => void) {
    return this.events.subscribe(listener);
  }
}

const DB_NAME = "luxe-builder";
const DB_VERSION = 1;
const PROJECTS = "projects";
const META = "meta";

const request = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });

/**
 * Projects in IndexedDB: hundreds of megabytes instead of localStorage's ~5 MB, so uploaded
 * images fit. Projects saved to localStorage by earlier versions are moved over on first open.
 */
export class IndexedDbRepository implements ProjectRepository {
  private db: Promise<IDBDatabase> | null = null;
  private events = broadcaster();

  private open(): Promise<IDBDatabase> {
    this.db ??= new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(PROJECTS)) db.createObjectStore(PROJECTS);
        if (!db.objectStoreNames.contains(META)) db.createObjectStore(META);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).then(async (db) => {
      await this.importLocalStorage(db);
      return db;
    });
    return this.db;
  }

  /** One-time move of projects saved by the localStorage repository. */
  private async importLocalStorage(db: IDBDatabase) {
    if (typeof localStorage === "undefined") return;
    const index = readIndex();
    const current = localStorage.getItem(CURRENT_KEY);
    if (!index.length && !current) return;
    const tx = db.transaction([PROJECTS, META], "readwrite");
    const projects = tx.objectStore(PROJECTS);
    const meta = tx.objectStore(META);
    const moved: string[] = [];
    for (const { id } of index) {
      const raw = localStorage.getItem(projectStorageKey(id));
      if (!raw) continue;
      try {
        projects.put(JSON.parse(raw), id);
        moved.push(id);
      } catch {
        // Unreadable entries stay in localStorage for the backup logic in loadProject.
      }
    }
    meta.put(index.filter((p) => moved.includes(p.id)), "index");
    if (current) meta.put(current, "current");
    await done(tx);
    for (const id of moved) localStorage.removeItem(projectStorageKey(id));
    localStorage.removeItem(INDEX_KEY);
    localStorage.removeItem(CURRENT_KEY);
  }

  private async meta<T>(key: string): Promise<T | undefined> {
    const db = await this.open();
    return request(db.transaction(META).objectStore(META).get(key)) as Promise<T | undefined>;
  }

  async list() {
    return (await this.meta<ProjectSummary[]>("index")) ?? [];
  }

  async load(id: string) {
    const db = await this.open();
    return (await request(db.transaction(PROJECTS).objectStore(PROJECTS).get(id))) ?? null;
  }

  async save(project: ProjectDocument) {
    const db = await this.open();
    const index = ((await this.list()) ?? []).filter((p) => p.id !== project.id);
    index.unshift(summary(project));
    const tx = db.transaction([PROJECTS, META], "readwrite");
    // Documents from the store are Immer-frozen; IndexedDB clones them, which is fine.
    tx.objectStore(PROJECTS).put(project, project.id);
    tx.objectStore(META).put(index, "index");
    await done(tx);
    this.events.post(project.id);
  }

  async remove(id: string) {
    const db = await this.open();
    const index = (await this.list()).filter((p) => p.id !== id);
    const tx = db.transaction([PROJECTS, META], "readwrite");
    tx.objectStore(PROJECTS).delete(id);
    tx.objectStore(META).put(index, "index");
    await done(tx);
  }

  async getCurrentId() {
    return (await this.meta<string>("current")) ?? null;
  }

  async setCurrentId(id: string) {
    const db = await this.open();
    const tx = db.transaction(META, "readwrite");
    tx.objectStore(META).put(id, "current");
    await done(tx);
  }

  subscribe(listener: (id: string) => void) {
    return this.events.subscribe(listener);
  }
}

function createRepository(): ProjectRepository {
  if (typeof indexedDB === "undefined") return new LocalStorageRepository();
  return new IndexedDbRepository();
}

export const repository: ProjectRepository = createRepository();
