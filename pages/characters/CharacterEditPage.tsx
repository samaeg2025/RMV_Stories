// rmv-stories/pages/characters/CharacterEditPage.tsx
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import * as Common from "../../components/common";
import CharacterGalleryCard from "../../components/characters/CharacterGalleryCard";
import { useData } from "../../contexts/DataContext";
import * as T from "../../types";

/** --- Constants & helpers --- */

const CAPS = { ATTACK: 5, DEFENSE: 5, FINISHER: 3, UTILITY: 2 } as const;
const CATS: T.MoveCategory[] = ["ATTACK", "DEFENSE", "FINISHER", "UTILITY"];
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
  const { getCharacter, addCharacter, updateCharacter } = useData();
  const [current, setCurrent] = useState<T.Character | null>(null);
  const [loading, setLoading] = useState(true);

  const isNew = !id || id === "new";

  useEffect(() => {
    if (isNew) {
      setLoading(false);
    } else if (id) {
      getCharacter(id).then((c) => {
        setCurrent(c || null);
        setLoading(false);
      });
    }
  }, [id, isNew, getCharacter]);


  // ----- form state (safe defaults) -----
  const [nameEn, setNameEn] = useState<string>("New Wrestler");
  const [nameAr, setNameAr] = useState<string>("");
  const [money, setMoney] = useState<number>(0);
  const [power, setPower] = useState<number>(50);

  const [defaultImage, setDefaultImage] = useState<string>("");
  const [images, setImages] = useState<string[]>([]);
  const [newImgUrl, setNewImgUrl] = useState("");

  const [attackIds, setAttackIds] = useState<string[]>([]);
  const [defenseIds, setDefenseIds] = useState<string[]>([]);
  const [finisherIds, setFinisherIds] = useState<string[]>([]);
  const [utilityIds, setUtilityIds] = useState<string[]>([]);

  useEffect(() => {
    if (current) {
      setNameEn(current.nameEn);
      setNameAr((current as any).nameAr || "");
      setMoney((current as any).money ?? 0);
      setPower(current.power ?? 50);
      setDefaultImage(safeStr(current.defaultImage) || "");
      setImages(safeArr(current.images as any));
      const loadout = current.loadout || { attackIds: [], defenseIds: [], finisherIds: [], utilityIds: [] };
      setAttackIds(safeArr(loadout.attackIds));
      setDefenseIds(safeArr(loadout.defenseIds));
      setFinisherIds(safeArr(loadout.finisherIds));
      setUtilityIds(safeArr(loadout.utilityIds));
    }
  }, [current]);


  const defaultFileRef = useRef<HTMLInputElement | null>(null);
  const galleryFileRef = useRef<HTMLInputElement | null>(null);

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

  // ----- save -----
  const onSave = async () => {
    const payload: Partial<T.Character> = {
      id: current?.id,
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
      createdAt: current?.createdAt,
    };

    if (isNew || !current) {
      const newChar = await addCharacter(payload as T.Character);
      navigate(`/characters/${newChar.id}`);
    } else {
      await updateCharacter({ ...current, ...payload });
      navigate(`/characters/${current.id}`);
    }
  };

  const title = isNew ? "Create Character" : `Edit ${current?.nameEn}`;

  if (loading) return <div className="p-8 text-center">Loading...</div>;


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
                <Common.Button size="sm" onClick={onSave}>
                  Save
                </Common.Button>
              </div>
            </div>
            <div className="mt-3 text-sm text-gray-500">
                Move loadout editing is temporarily disabled.
            </div>
          </Common.Card>
        </div>
      </div>
    </div>
  );
};

export default CharacterEditPage;
