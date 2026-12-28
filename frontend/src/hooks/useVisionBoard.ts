import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  isUuid,
  slugify,
  syncApi,
  type BackendVisionCategory,
  type BackendVisionItem,
} from '../lib/syncService';
import {
  DEFAULT_VISION_CATEGORIES,
  type VisionBoardState,
  type VisionCardLayout,
  type VisionCardTint,
  type VisionCategory,
  type VisionInspiration,
  type VisionItem,
  type VisionSticker,
} from '../types/vision';

async function uploadDataUrlToStorage(
  dataUrl: string,
): Promise<{ storagePath: string } | { storagePath: null; reason: string }> {
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const contentType = blob.type || 'image/webp';
    const uploadMeta = await syncApi.requestVisionUploadUrl(contentType, blob.size);
    const putRes = await fetch(uploadMeta.signed_url, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: blob,
    });
    if (!putRes.ok) {
      return { storagePath: null, reason: 'Could not upload image to Storage — kept locally.' };
    }
    return { storagePath: uploadMeta.storage_path };
  } catch {
    return {
      storagePath: null,
      reason: 'Cloud image upload is not configured yet — photo kept on this device.',
    };
  }
}

function mapBackendCategory(c: BackendVisionCategory): VisionCategory {
  return {
    id: c.slug || c.id,
    label: c.label,
    color: c.color,
    isCustom: c.is_custom,
  };
}

function mapBackendVisionItem(
  item: BackendVisionItem,
  catUuidToId: Map<string, string>,
  imageUrl: string | null,
): VisionItem {
  return {
    id: item.id,
    title: item.title,
    description: item.description ?? '',
    categoryId: (item.category_id && catUuidToId.get(item.category_id)) || 'own-dreams',
    imageDataUrl: imageUrl,
    imageStoragePath: item.storage_path,
    targetDate: item.target_date ?? '',
    notes: item.notes ?? '',
    favorite: item.favorite,
    layout: item.layout,
    tint: item.tint,
    sticker: item.sticker,
    trackProgress: item.track_progress,
    progressPct: item.progress_pct,
    order: item.order_index,
    rotation: Number(item.rotation) || 0,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
  };
}

const STORAGE_KEY = 'ananyas-room-vision-v1';

export interface VisionItemDraft {
  title: string;
  description: string;
  categoryId: string;
  imageDataUrl: string | null;
  targetDate: string;
  notes: string;
  layout: VisionCardLayout;
  tint: VisionCardTint;
  sticker: VisionSticker;
  trackProgress: boolean;
  progressPct: number;
}

const DEFAULT_INSPIRATION: VisionInspiration = {
  featuredQuote: 'Build a life that feels as lovely inside as it looks from the outside.',
  dreamingAbout: 'Slow mornings, meaningful craft, cozy spaces & places I haven’t seen yet.',
  featuredGoal: 'Grow softly into work I’m proud of.',
};

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function randomTilt(): number {
  const tilts = [-1.4, -0.8, -0.4, 0, 0.4, 0.9, 1.3];
  return tilts[Math.floor(Math.random() * tilts.length)];
}

/** Compress uploaded device images cleanly so localStorage stays fast & safe. */
export async function compressImageFile(file: File, maxWidth = 900): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file.');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL('image/webp', 0.82));
        } catch {
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function loadVisionState(): VisionBoardState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VisionBoardState>;
      return {
        version: 1,
        items: Array.isArray(parsed.items) ? parsed.items : [],
        categories:
          Array.isArray(parsed.categories) && parsed.categories.length > 0
            ? parsed.categories
            : DEFAULT_VISION_CATEGORIES,
        inspiration: {
          featuredQuote:
            typeof parsed.inspiration?.featuredQuote === 'string'
              ? parsed.inspiration.featuredQuote
              : DEFAULT_INSPIRATION.featuredQuote,
          dreamingAbout:
            typeof parsed.inspiration?.dreamingAbout === 'string'
              ? parsed.inspiration.dreamingAbout
              : DEFAULT_INSPIRATION.dreamingAbout,
          featuredGoal:
            typeof parsed.inspiration?.featuredGoal === 'string'
              ? parsed.inspiration.featuredGoal
              : DEFAULT_INSPIRATION.featuredGoal,
        },
      };
    }
  } catch {
    // Fall through to clean empty state (zero random external images!)
  }
  return {
    version: 1,
    items: [],
    categories: DEFAULT_VISION_CATEGORIES,
    inspiration: DEFAULT_INSPIRATION,
  };
}

export function useVisionBoard() {
  const { user, session } = useAuth();
  const [state, setState] = useState<VisionBoardState>(() => loadVisionState());
  const stateRef = useRef<VisionBoardState>(state);
  stateRef.current = state;
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const isSignedIn = Boolean(user && session?.access_token);
  const hydratedUserRef = useRef<string | null>(null);
  const catIdToUuidRef = useRef<Map<string, string>>(new Map());
  const catUuidToIdRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setStorageWarning(null);
    } catch {
      setStorageWarning('Browser storage is nearly full — try removing a large photo or using smaller images.');
    }
  }, [state]);

  // Hydrate categories, items & signed Storage image URLs when signed in
  useEffect(() => {
    if (!isSignedIn || !user) {
      hydratedUserRef.current = null;
      return;
    }
    if (hydratedUserRef.current === user.id) return;
    hydratedUserRef.current = user.id;

    let cancelled = false;
    void (async () => {
      try {
        const [cloudCats, cloudItems] = await Promise.all([
          syncApi.listVisionCategories(),
          syncApi.listVisionItems(),
        ]);
        if (cancelled) return;

        let activeCats = cloudCats;
        if (activeCats.length === 0) {
          const seeded: BackendVisionCategory[] = [];
          for (let i = 0; i < DEFAULT_VISION_CATEGORIES.length; i++) {
            const c = DEFAULT_VISION_CATEGORIES[i];
            const created = await syncApi.createVisionCategory({
              slug: c.id,
              label: c.label,
              color: c.color,
              is_custom: false,
              display_order: i,
            });
            seeded.push(created);
          }
          activeCats = seeded;
        }

        const idToUuid = new Map<string, string>();
        const uuidToId = new Map<string, string>();
        for (const c of activeCats) {
          idToUuid.set(c.slug || c.id, c.id);
          idToUuid.set(c.id, c.id);
          uuidToId.set(c.id, c.slug || c.id);
        }
        catIdToUuidRef.current = idToUuid;
        catUuidToIdRef.current = uuidToId;

        if (cloudItems.length > 0) {
          const localById = new Map(stateRef.current.items.map((i) => [i.id, i]));
          const hydratedItems: VisionItem[] = await Promise.all(
            cloudItems.map(async (item) => {
              let imgUrl: string | null = localById.get(item.id)?.imageDataUrl ?? null;
              if (item.storage_path) {
                try {
                  const signed = await syncApi.getVisionImageUrl(item.id);
                  imgUrl = signed.signed_url;
                } catch {
                  // Keep local preview fallback if Storage isn't configured yet
                }
              }
              return mapBackendVisionItem(item, uuidToId, imgUrl);
            }),
          );
          if (!cancelled) {
            setState((prev) => ({
              ...prev,
              categories: activeCats.map(mapBackendCategory),
              items: hydratedItems,
            }));
          }
        } else if (!cancelled) {
          setState((prev) => ({
            ...prev,
            categories: activeCats.map(mapBackendCategory),
          }));
        }
      } catch {
        hydratedUserRef.current = null;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isSignedIn, user]);

  const orderedItems = useMemo(
    () => [...state.items].sort((a, b) => a.order - b.order),
    [state.items],
  );

  const addItem = useCallback(
    (draft: VisionItemDraft) => {
      const now = new Date().toISOString();
      const tempId = makeId('dream');
      const rotation = randomTilt();
      const order = stateRef.current.items.length;
      const next: VisionItem = {
        ...draft,
        id: tempId,
        title: draft.title.trim(),
        description: draft.description.trim(),
        notes: draft.notes.trim(),
        favorite: false,
        order,
        rotation,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({ ...prev, items: [...prev.items, next] }));

      if (isSignedIn) {
        void (async () => {
          let storagePath: string | null = null;
          if (draft.imageDataUrl?.startsWith('data:image/')) {
            const uploaded = await uploadDataUrlToStorage(draft.imageDataUrl);
            if (uploaded.storagePath !== null) {
              storagePath = uploaded.storagePath;
            } else {
              setStorageWarning(uploaded.reason);
            }
          }
          const categoryUuid = catIdToUuidRef.current.get(draft.categoryId) ?? null;
          const created = await syncApi.createVisionItem({
            category_id: categoryUuid,
            title: next.title,
            description: next.description || null,
            storage_path: storagePath,
            target_date: next.targetDate || null,
            notes: next.notes || null,
            favorite: false,
            layout: next.layout,
            tint: next.tint,
            sticker: next.sticker,
            track_progress: next.trackProgress,
            progress_pct: next.progressPct,
            rotation,
            order_index: order,
          });
          setState((prev) => ({
            ...prev,
            items: prev.items.map((item) =>
              item.id === tempId
                ? { ...item, id: created.id, imageStoragePath: created.storage_path }
                : item,
            ),
          }));
        })().catch(() => {});
      }
    },
    [isSignedIn],
  );

  const updateItem = useCallback(
    (id: string, draft: VisionItemDraft) => {
      const existing = stateRef.current.items.find((i) => i.id === id);
      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === id
            ? {
                ...item,
                ...draft,
                title: draft.title.trim(),
                description: draft.description.trim(),
                notes: draft.notes.trim(),
                updatedAt: new Date().toISOString(),
              }
            : item,
        ),
      }));

      if (isSignedIn && isUuid(id)) {
        void (async () => {
          let storagePath: string | null | undefined = existing?.imageStoragePath;
          if (draft.imageDataUrl?.startsWith('data:image/')) {
            const uploaded = await uploadDataUrlToStorage(draft.imageDataUrl);
            if (uploaded.storagePath !== null) {
              storagePath = uploaded.storagePath;
            } else {
              setStorageWarning(uploaded.reason);
            }
          } else if (draft.imageDataUrl === null && existing?.imageStoragePath) {
            await syncApi.deleteVisionItemImage(id).catch(() => {});
            storagePath = null;
          }
          const categoryUuid = catIdToUuidRef.current.get(draft.categoryId) ?? null;
          await syncApi.updateVisionItem(id, {
            category_id: categoryUuid,
            title: draft.title.trim(),
            description: draft.description.trim() || null,
            storage_path: storagePath ?? null,
            target_date: draft.targetDate || null,
            notes: draft.notes.trim() || null,
            layout: draft.layout,
            tint: draft.tint,
            sticker: draft.sticker,
            track_progress: draft.trackProgress,
            progress_pct: draft.progressPct,
          });
        })().catch(() => {});
      }
    },
    [isSignedIn],
  );

  const deleteItem = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        items: prev.items
          .filter((item) => item.id !== id)
          .map((item, idx) => ({ ...item, order: idx })),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi.deleteVisionItem(id).catch(() => {});
      }
    },
    [isSignedIn],
  );

  const toggleFavorite = useCallback(
    (id: string) => {
      const target = stateRef.current.items.find((i) => i.id === id);
      const nextFav = target ? !target.favorite : true;
      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === id
            ? { ...item, favorite: nextFav, updatedAt: new Date().toISOString() }
            : item,
        ),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi.updateVisionItem(id, { favorite: nextFav }).catch(() => {});
      }
    },
    [isSignedIn],
  );

  const updateItemProgress = useCallback(
    (id: string, progressPct: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(progressPct)));
      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === id
            ? { ...item, trackProgress: true, progressPct: clamped, updatedAt: new Date().toISOString() }
            : item,
        ),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi
          .updateVisionItem(id, { track_progress: true, progress_pct: clamped })
          .catch(() => {});
      }
    },
    [isSignedIn],
  );

  const reorderItems = useCallback(
    (sourceId: string, targetId: string) => {
      if (sourceId === targetId) return;
      const sorted = [...stateRef.current.items].sort((a, b) => a.order - b.order);
      const from = sorted.findIndex((i) => i.id === sourceId);
      const to = sorted.findIndex((i) => i.id === targetId);
      if (from < 0 || to < 0) return;
      const [moved] = sorted.splice(from, 1);
      sorted.splice(to, 0, moved);
      const reordered = sorted.map((item, idx) => ({ ...item, order: idx }));
      setState((prev) => ({ ...prev, items: reordered }));
      if (isSignedIn) {
        const uuids = reordered.map((i) => i.id).filter(isUuid);
        if (uuids.length > 0) {
          void syncApi.reorderVisionItems(uuids).catch(() => {});
        }
      }
    },
    [isSignedIn],
  );

  const shuffleItems = useCallback(() => {
    const arr = [...stateRef.current.items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    const shuffled = arr.map((item, idx) => ({ ...item, order: idx, rotation: randomTilt() }));
    setState((prev) => ({ ...prev, items: shuffled }));
    if (isSignedIn) {
      const uuids = shuffled.map((i) => i.id).filter(isUuid);
      if (uuids.length > 0) {
        void syncApi.reorderVisionItems(uuids).catch(() => {});
      }
    }
  }, [isSignedIn]);

  const addCategory = useCallback(
    (label: string, color = '#E07AB5') => {
      const clean = label.trim();
      if (!clean) return null;
      if (stateRef.current.categories.some((c) => c.label.toLowerCase() === clean.toLowerCase())) {
        return null;
      }
      const slug = slugify(clean);
      setState((prev) => ({
        ...prev,
        categories: [...prev.categories, { id: slug, label: clean, color, isCustom: true }],
      }));
      if (isSignedIn) {
        void syncApi
          .createVisionCategory({
            slug,
            label: clean,
            color,
            is_custom: true,
            display_order: stateRef.current.categories.length,
          })
          .then((created) => {
            catIdToUuidRef.current.set(created.slug, created.id);
            catIdToUuidRef.current.set(created.id, created.id);
            catUuidToIdRef.current.set(created.id, created.slug);
          })
          .catch(() => {});
      }
      return slug;
    },
    [isSignedIn],
  );

  const removeCategory = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
      }));
      if (isSignedIn) {
        const uuid = catIdToUuidRef.current.get(id) ?? (isUuid(id) ? id : undefined);
        if (uuid) {
          void syncApi.deleteVisionCategory(uuid).catch(() => {});
        }
      }
    },
    [isSignedIn],
  );

  const updateInspiration = useCallback((patch: Partial<VisionInspiration>) => {
    setState((prev) => ({
      ...prev,
      inspiration: { ...prev.inspiration, ...patch },
    }));
  }, []);

  const stats = useMemo(
    () => ({
      total: state.items.length,
      favorites: state.items.filter((i) => i.favorite).length,
      withPhotos: state.items.filter((i) => Boolean(i.imageDataUrl)).length,
    }),
    [state.items],
  );

  return {
    items: orderedItems,
    categories: state.categories,
    inspiration: state.inspiration,
    stats,
    storageWarning,
    addItem,
    updateItem,
    deleteItem,
    toggleFavorite,
    updateItemProgress,
    reorderItems,
    shuffleItems,
    addCategory,
    removeCategory,
    updateInspiration,
  };
}
