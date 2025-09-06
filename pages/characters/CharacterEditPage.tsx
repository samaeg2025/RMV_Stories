// rmv-stories/pages/characters/CharacterEditPage.tsx
import React, { useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import * as Common from "../../components/common";
import CharacterGalleryCard from "../../components/characters/CharacterGalleryCard";
import { useData } from "../../contexts/DataContext";
import * as T from "../../types";

/** --- Constants & helpers --- */

const CAPS = { ATTACK: 5, DEFENSE: 5, FINISHER: 3, UTILITY: 2 } as const;
const CATS: T.MoveCategory[] = ["ATTACK", "DEFENSE", "FINISHER", "UTILITY"];
const newId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const safeStr = (s?: string | null) => (typeof s === "string" && s.trim() ? s.trim() : "");
const safeArr = <A,>(a?: A[] | null): A[] => (Array.isArray(a) ? a : []);
const normalizeCat = (raw: any): T.MoveCategory => {
  const s = typeof raw === "string" ? raw.trim().toUpperCase() : "";
  return (CATS as string[]).includes(s) ? (s as T.MoveCategory) : "ATTACK";
};

const fileToDataURL = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="text-xs font-semibold tracking-wide text-gray-500 uppercase">{children}</div>
);

const Badge: React.FC<{ children: React.ReactNode; tone?: "default" | "ok" | "warn" }> = ({
  children,
  tone = "default",
}) => {
  const cls =
    tone === "ok"
      ? "bg-emerald-600 text-white"
      : tone === "warn"
      ? "bg-amber-600 text-white"
      : "bg-gray-200 dark:bg-gray-800 text-gray-800 dark:text-gray-100";
  return <span className={`inline-block text-[11px] px-2 py-1 rounded ${cls}`}>{children}</span>;
};

/** --- Component --- */

const CharacterEditPage: React.FC = () => {
  const { id } = useParams(); // "new" or existing id
  const navigate = useNavigate();
  const { characters, moves, addCharacter, updateCharacter, settings } = useData();

  const isNew = !id || id === "new";
  const current = useMemo(() => (isNew ? null : characters.find((c) => c.id === id) || null), [characters, id, isNew]);

  // ----- form state (safe defaults) -----
  const [nameEn, setNameEn] = useState<string>(current?.nameEn || "New Wrestler");
  const [nameAr, setNameAr] = useState<string>((current as any)?.nameAr || "");
  const [money, setMoney] = useState<number>((current as any)?.money ?? 0);
  const [power, setPower] = useState<number>(current?.power ?? 50);

  const [defaultImage, setDefaultImage] = useState<string>(safeStr(current?.defaultImage) || "");
  const [images, setImages] = useState<string[]>(safeArr(current?.images));
  const [newImgUrl, setNewImgUrl] = useState("");

  const initialLoadout = current?.loadout || {
    attackIds: [],
    defenseIds: [],
    finisherIds: [],
    utilityIds: [],
  };

  const [attackIds, setAttackIds] = useState<string[]>(safeArr(initialLoadout.attackIds));
  const [defenseIds, setDefenseIds] = useState<string[]>(safeArr(initialLoadout.defenseIds));
  const [finisherIds, setFinisherIds] = useState<string[]>(safeArr(initialLoadout.finisherIds));
  const [utilityIds, setUtilityIds] = useState<string[]>(safeArr(initialLoadout.utilityIds));

  const [tab, setTab] = useState<T.MoveCategory>("ATTACK");
  const [query, setQuery] = useState("");

  const defaultFileRef = useRef<HTMLInputElement | null>(null);
  const galleryFileRef = useRef<HTMLInputElement | null>(null);

  // ----- derived -----
  const meta: Record<string, any> = (settings as any)?.moveMeta || {};

  const byCat = useMemo(() => {
    const map: Record<T.MoveCategory, T.Move[]> = {
      ATTACK: [],
      DEFENSE: [],
      FINISHER: [],
      UTILITY: [],
    };
    for (const mv of safeArr(moves)) {
      const cat = normalizeCat(mv?.category);
      map[cat].push(mv);
    }
    CATS.forEach((k) => map[k].sort((a, b) => (a?.name || "").localeCompare(b?.name || "")));
    return map;
  }, [moves]);

  const selectedSet = useMemo(
    () => new Set<string>([...attackIds, ...defenseIds, ...finisherIds, ...utilityIds]),
    [attackIds, defenseIds, finisherIds, utilityIds]
  );

  const filtered = useMemo(() => {
    const list = byCat[tab] || [];
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter((mv) => (mv?.name || "").toLowerCase().includes(q));
  }, [byCat, tab, query]);

  // ----- image handlers -----
  const onUploadDefault = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const dataUrl = await fileToDataURL(f);
    setDefaultImage(safeStr(dataUrl));
    e.target.value = "";
  };

  const onUploadGallery = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const dataUrls = await Promise.all(files.map(fileToDataURL));
    setImages((prev) => [...safeArr(prev), ...dataUrls.map((u) => safeStr(u)).filter(Boolean) as string[]]);
    e.target.value = "";
  };

  const addImageByUrl = () => {
    const s = safeStr(newImgUrl);
    if (!s) return;
    setImages((prev) => [...safeArr(prev), s]);
    setNewImgUrl("");
  };

  const removeImage = (i: number) => setImages((prev) => safeArr(prev).filter((_, idx) => idx !== i));

  // ----- loadout ops -----
  const addMoveToLoadout = (mv: T.Move) => {
    const id = mv.id;
    if (selectedSet.has(id)) return;
    const cat = normalizeCat(mv.category);
    if (cat === "ATTACK" && attackIds.length < CAPS.ATTACK) setAttackIds((p) => [...p, id]);
    else if (cat === "DEFENSE" && defenseIds.length < CAPS.DEFENSE) setDefenseIds((p) => [...p, id]);
    else if (cat === "FINISHER" && finisherIds.length < CAPS.FINISHER) setFinisherIds((p) => [...p, id]);
    else if (cat === "UTILITY" && utilityIds.length < CAPS.UTILITY) setUtilityIds((p) => [...p, id]);
  };

  const removeMoveFromLoadout = (id: string) => {
    setAttackIds((p) => p.filter((x) => x !== id));
    setDefenseIds((p) => p.filter((x) => x !== id));
    setFinisherIds((p) => p.filter((x) => x !== id));
    setUtilityIds((p) => p.filter((x) => x !== id));
  };

  const randomizeCategory = (cat: T.MoveCategory) => {
    const pool = byCat[cat] || [];
    const cap = CAPS[cat as keyof typeof CAPS] as number;
    const ids = new Set<string>();
    // simple random sample without duplicates
    for (let i = 0; i < 2000 && ids.size < Math.min(cap, pool.length); i++) {
      const mv = pool[Math.floor(Math.random() * pool.length)];
      if (!mv) break;
      ids.add(mv.id);
    }
    const picked = Array.from(ids);
    if (cat === "ATTACK") setAttackIds(picked);
    else if (cat === "DEFENSE") setDefenseIds(picked);
    else if (cat === "FINISHER") setFinisherIds(picked);
    else setUtilityIds(picked);
  };

  const randomizeAll = () => {
    randomizeCategory("ATTACK");
    randomizeCategory("DEFENSE");
    randomizeCategory("FINISHER");
    randomizeCategory("UTILITY");
  };

  // ----- save -----
  const onSave = async () => {
    const payload: T.Character = {
      id: current?.id || newId(),
      nameEn: safeStr(nameEn) || "New Wrestler",
      nameAr: safeStr(nameAr) || undefined,
      money: Math.max(0, Math.floor(Number.isFinite(money) ? Number(money) : 0)),
      power: Math.max(0, Math.min(100, Number(power) || 0)),
      defaultImage: safeStr(defaultImage), // may be ""
      images: safeArr(images).map((u) => safeStr(u)).filter(Boolean) as string[],
      loadout: {
        attackIds: safeArr(attackIds),
        defenseIds: safeArr(defenseIds),
        finisherIds: safeArr(finisherIds),
        utilityIds: safeArr(utilityIds),
      },
      matchesWon: current?.matchesWon ?? 0,
      matchesLost: current?.matchesLost ?? 0,
      createdAt: current?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (isNew || !current) {
      await addCharacter(payload);
      navigate(`/characters/${payload.id}`);
    } else {
      await updateCharacter(payload);
      navigate(`/characters/${payload.id}`);
    }
  };

  const title = isNew ? "Create Character" : `Edit ${current?.nameEn}`;
  const capFor = (k: T.MoveCategory) =>
    k === "ATTACK" ? attackIds.length : k === "DEFENSE" ? defenseIds.length : k === "FINISHER" ? finisherIds.length : utilityIds.length;

  return (
    <div className="max-w-7xl mx-auto p-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-gray-500">Upload profile & gallery images and assign move loadouts.</p>
        </div>
        <div className="flex items-center gap-2">
          <Common.Button variant="secondary" onClick={() => navigate("/characters")}>
            Back to Characters
          </Common.Button>
          <Common.Button variant="ghost" onClick={() => navigate("/moves")}>
            Manage Moves
          </Common.Button>
          <Common.Button onClick={onSave}>Save</Common.Button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT: Profile & images */}
        <div className="lg:col-span-1 space-y-6">
          <Common.Card className="p-6">
            <SectionLabel>Basics</SectionLabel>

            <label className="block text-sm mt-2">
              <div className="mb-1">Name (English)</div>
              <input
                className="w-full border rounded px-3 py-2 text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
              />
            </label>

            <label className="block text-sm mt-3">
              <div className="mb-1">الاسم بالعربية (Arabic Name)</div>
              <input
                dir="rtl"
                className="w-full border rounded px-3 py-2 text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="اكتب الاسم هنا"
              />
            </label>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <label className="block text-sm">
                <div className="mb-1">Power</div>
                <input
                  type="number"
                  min={0}
                  max={100}
                  className="w-full border rounded px-3 py-2 text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={power}
                  onChange={(e) => setPower(Number(e.target.value))}
                />
              </label>

              <label className="block text-sm">
                <div className="mb-1">Money</div>
                <input
                  type="number"
                  min={0}
                  className="w-full border rounded px-3 py-2 text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={money}
                  onChange={(e) => setMoney(Number(e.target.value))}
                />
              </label>
            </div>
          </Common.Card>

          <Common.Card className="p-6">
            <SectionLabel>Profile Image (Upload)</SectionLabel>
            <div className="mt-3 flex items-center gap-3">
              <Common.Button onClick={() => defaultFileRef.current?.click()}>
                Upload Profile Image
              </Common.Button>
              <input type="file" accept="image/*" ref={defaultFileRef} onChange={onUploadDefault} className="hidden" />
            </div>
            {safeStr(defaultImage) ? (
              <div className="mt-3">
                <img
                  src={defaultImage}
                  alt=""
                  className="w-full h-48 object-cover rounded border border-gray-200 dark:border-gray-800"
                />
              </div>
            ) : (
              <div className="mt-3 text-sm text-gray-500">No profile image uploaded.</div>
            )}
          </Common.Card>

          <Common.Card className="p-6">
            <SectionLabel>Gallery Images (Upload)</SectionLabel>
            <div className="mt-3 flex items-center gap-3">
              <Common.Button onClick={() => galleryFileRef.current?.click()}>Upload Images</Common.Button>
              <input
                type="file"
                multiple
                accept="image/*"
                ref={galleryFileRef}
                onChange={onUploadGallery}
                className="hidden"
              />
            </div>

            <div className="mt-3 flex gap-2">
              <input
                className="flex-1 border rounded px-3 py-2 text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                placeholder="Or paste an image URL… (optional)"
                value={newImgUrl}
                onChange={(e) => setNewImgUrl(e.target.value)}
              />
              <Common.Button onClick={addImageByUrl}>Add</Common.Button>
            </div>

            {safeArr(images).length > 0 ? (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {safeArr(images).map((u, i) => (
                  <div key={`${u || "img"}_${i}`} className="relative">
                    {safeStr(u) ? (
                      <img
                        src={u}
                        alt=""
                        className="w-full h-24 object-cover rounded border border-gray-200 dark:border-gray-800"
                      />
                    ) : (
                      <div className="w-full h-24 bg-gray-200 rounded" />
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="absolute top-1 right-1 text-xs px-2 py-1 rounded bg-black/60 text-white"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3 text-sm text-gray-500">No gallery images yet.</div>
            )}
          </Common.Card>

          <Common.Card className="p-6">
            <SectionLabel>Preview</SectionLabel>
            <div className="mt-3">
              <CharacterGalleryCard
                character={{
                  id: current?.id || "temp",
                  nameEn,
                  nameAr,
                  power,
                  defaultImage: safeStr(defaultImage) || undefined,
                  images: safeArr(images),
                  matchesWon: current?.matchesWon ?? 0,
                  matchesLost: current?.matchesLost ?? 0,
                } as any}
                showThumbnails={true}
                imageHeightClass="h-56"
              />
            </div>
          </Common.Card>
        </div>

        {/* RIGHT: Loadout Builder */}
        <div className="lg:col-span-2 space-y-6">
          <Common.Card className="p-6">
            <div className="flex items-center justify-between">
              <SectionLabel>Move Loadout</SectionLabel>
              <div className="flex items-center gap-2">
                <Common.Button size="sm" variant="secondary" onClick={randomizeAll}>
                  Randomize All
                </Common.Button>
                <Common.Button size="sm" onClick={onSave}>
                  Save
                </Common.Button>
              </div>
            </div>

            {/* Tabs */}
            <div className="mt-3 border-b border-gray-200 dark:border-gray-800">
              {CATS.map((t) => {
                const sel = tab === t;
                const count = capFor(t);
                const cap = CAPS[t];
                const tone = count >= cap ? "warn" : "ok";
                return (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`px-3 py-2 -mb-px text-sm font-semibold ${
                      sel
                        ? "border-b-2 border-indigo-600 text-indigo-600"
                        : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    }`}
                  >
                    {t} <Badge tone={tone as any}>{count}/{cap}</Badge>
                  </button>
                );
              })}
            </div>

            {/* Search */}
            <div className="mt-3 flex items-center gap-2">
              <input
                className="flex-1 border rounded px-3 py-2 text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                placeholder={`Search ${tab.toLowerCase()} moves…`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <Common.Button variant="ghost" size="sm" onClick={() => randomizeCategory(tab)}>
                Randomize {tab}
              </Common.Button>
            </div>

            {/* Move list */}
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
              {filtered.map((mv) => {
                const m = meta[mv.id] || {};
                const picked = selectedSet.has(mv.id);
                return (
                  <div
                    key={mv.id}
                    className={`flex items-center gap-2 border rounded px-2 py-1 text-xs ${
                      picked
                        ? "bg-indigo-50 border-indigo-300 dark:bg-indigo-900/20 dark:border-indigo-800"
                        : "border-gray-200 dark:border-gray-800"
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="truncate font-medium">
                        {mv.name} {m.requiredLevel ? <span className="opacity-60">• Lv {m.requiredLevel}</span> : null}
                      </div>
                      <div className="opacity-60">
                        {mv.category} • DMG {mv.baseDamage ?? 0} • HIT {Math.round((mv.baseHit ?? 0) * 100)}%
                        {normalizeCat(mv.category) === "DEFENSE" ? <> • BLK {Math.round((mv.baseBlock ?? 0) * 100)}%</> : null}
                      </div>
                    </div>
                    {picked ? (
                      <Common.Button size="sm" variant="ghost" onClick={() => removeMoveFromLoadout(mv.id)}>
                        Remove
                      </Common.Button>
                    ) : (
                      <Common.Button
                        size="sm"
                        onClick={() => addMoveToLoadout(mv)}
                        disabled={
                          (normalizeCat(mv.category) === "ATTACK" && attackIds.length >= CAPS.ATTACK) ||
                          (normalizeCat(mv.category) === "DEFENSE" && defenseIds.length >= CAPS.DEFENSE) ||
                          (normalizeCat(mv.category) === "FINISHER" && finisherIds.length >= CAPS.FINISHER) ||
                          (normalizeCat(mv.category) === "UTILITY" && utilityIds.length >= CAPS.UTILITY)
                        }
                      >
                        Add
                      </Common.Button>
                    )}
                  </div>
                );
              })}
              {filtered.length === 0 && (
                <div className="text-sm text-gray-500 p-3 border rounded">
                  No moves found. Try clearing the search or switch tabs.
                </div>
              )}
            </div>

            {/* Selected summary */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                ["Selected Attack", attackIds],
                ["Selected Defense", defenseIds],
                ["Selected Finisher", finisherIds],
                ["Selected Utility", utilityIds],
              ].map(([label, list]) => (
                <div key={label as string}>
                  <div className="mb-2 text-xs font-semibold text-gray-500 uppercase">{label}</div>
                  <div className="flex flex-col gap-1">
                    {safeArr(list as string[]).map((mid) => {
                      const mv = moves.find((m) => m.id === mid);
                      return mv ? (
                        <div key={mid} className="flex items-center justify-between text-xs border rounded px-2 py-1">
                          <span className="truncate">{mv.name}</span>
                          <button className="text-rose-600" onClick={() => removeMoveFromLoadout(mid)}>
                            Remove
                          </button>
                        </div>
                      ) : null;
                    })}
                    {safeArr(list as string[]).length === 0 && <div className="text-xs text-gray-500">None</div>}
                  </div>
                </div>
              ))}
            </div>
          </Common.Card>
        </div>
      </div>
    </div>
  );
};

export default CharacterEditPage;
