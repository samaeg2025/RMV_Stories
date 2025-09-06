// rmv-stories/pages/wrestling/MatchViewPage.tsx
import React, { useMemo, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import * as T from "../../types";
import { useData } from "../../contexts/DataContext";
import * as Common from "../../components/common";
import NotFoundPage from "../common/NotFoundPage";
import CharacterGalleryCard from "../../components/characters/CharacterGalleryCard";
import { useTurnEngine } from "../../hooks/useTurnEngine";
import { generateMatchStory } from "../../services/geminiService";

/* ---------- small UI helpers ---------- */

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-xl font-bold mb-3">{children}</h3>
);

const Bar: React.FC<{ label: string; value: number; className?: string }> = ({
  label,
  value,
  className,
}) => {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={`w-full ${className || ""}`}>
      <div className="flex justify-between text-xs mb-1">
        <span className="uppercase tracking-wide text-gray-500">{label}</span>
        <span className="text-gray-400">{v}%</span>
      </div>
      <div className="h-2 rounded bg-gray-200 dark:bg-gray-800 overflow-hidden">
        <div className="h-full bg-indigo-600 transition-[width]" style={{ width: `${v}%` }} />
      </div>
    </div>
  );
};

const Tabs: React.FC<{
  tabs: string[];
  active: string;
  onChange: (t: string) => void;
}> = ({ tabs, active, onChange }) => (
  <div className="border-b border-gray-200 dark:border-gray-800 mb-3">
    {tabs.map((t) => {
      const sel = active === t;
      return (
        <button
          key={t}
          onClick={() => onChange(t)}
          className={`px-3 py-2 -mb-px text-sm font-semibold ${sel
            ? "border-b-2 border-indigo-600 text-indigo-600"
            : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          }`}
        >
          {t}
        </button>
      );
    })}
  </div>
);

const MovePill: React.FC<{
  move: T.Move;
  onPick?: () => void;
  disabled?: boolean;
}> = ({ move, onPick, disabled }) => (
  <button
    disabled={disabled}
    onClick={onPick}
    className={`w-full text-left border rounded px-3 py-2 text-sm mb-2 ${disabled
      ? "opacity-60 cursor-not-allowed"
      : "hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/10"
    } border-gray-200 dark:border-gray-800`}
  >
    <div className="font-semibold truncate">{move.name}</div>
    <div className="text-xs opacity-70">
      {move.category} • DMG {move.baseDamage ?? 0} • HIT {Math.round((move.baseHit ?? 0) * 100)}%
      {move.category === "DEFENSE" ? <> • BLK {Math.round((move.baseBlock ?? 0) * 100)}%</> : null}
      {move.staminaCost ? <> • STA {move.staminaCost}</> : null}
    </div>
  </button>
);

/* ---------- helpers ---------- */

const toDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });

/* ---------- component ---------- */

const MatchViewPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { matches, characters, updateMatch, updateCharacter } = useData();

  const match = useMemo(() => matches.find((m) => m.id === id), [matches, id]);
  if (!match) return <NotFoundPage message="Match not found." />;

  const wrestlers: T.Character[] = useMemo(() => {
    const list = (match.wrestlerIds || [])
      .map((wid) => characters.find((c) => c.id === wid))
      .filter(Boolean) as T.Character[];
    return list.slice(0, 2);
  }, [match, characters]);

  const [storyEditing, setStoryEditing] = useState(false);
  const [storyDraft, setStoryDraft] = useState(match.story || "");
  const [isGeneratingStory, setIsGeneratingStory] = useState(false);

  // Engine
  const engine = useTurnEngine(match, wrestlers, {
    onLog: async (logEntry) => {
      const next = { ...match, log: [...(match.log || []), logEntry], updatedAt: new Date().toISOString() };
      await updateMatch(next);
    },
    onFinish: async (final) => {
      if (match.status === "finished") return;

      const winnerId = final?.winnerId || final?.result?.winnerId || null;
      const next: T.Match = {
        ...match,
        status: "finished",
        winnerId: winnerId || undefined,
        log: final?.log && final.log.length ? final.log : match.log,
        updatedAt: new Date().toISOString(),
      };
      await updateMatch(next);

      if (winnerId) {
        const loserId = (match.wrestlerIds || []).find((x) => x !== winnerId);
        const winner = characters.find((c) => c.id === winnerId);
        const loser = characters.find((c) => c.id === loserId);

        if (winner) {
          await updateCharacter({
            ...winner,
            matchesWon: (winner.matchesWon ?? 0) + 1,
            power: Math.min(100, (winner.power ?? 50) + 1),
            updatedAt: new Date().toISOString(),
          });
        }
        if (loser) {
          await updateCharacter({
            ...loser,
            matchesLost: (loser.matchesLost ?? 0) + 1,
            power: Math.max(0, (loser.power ?? 50) - 1),
            updatedAt: new Date().toISOString(),
          });
        }
      }
    },
  });

  const snap = engine.snap;
  const control = match.control || {};
  const isHuman = (charId: string) => control[charId] === "human";
  const finished = match.status === "finished";

  const bothCpu =
    wrestlers.length === 2 &&
    control[wrestlers[0].id] !== "human" &&
    control[wrestlers[1].id] !== "human" &&
    !finished;

  // Active turn / move picker
  const [tab, setTab] = useState<"ATTACK" | "DEFENSE" | "FINISHER">("ATTACK");
  const turnOwnerId = snap?.turnOwnerId || snap?.attackerId || match.wrestlerIds?.[0];
  const defenderId =
    snap?.defenderId && snap.defenderId !== turnOwnerId
      ? snap.defenderId
      : match.wrestlerIds?.find((x) => x !== turnOwnerId);
  const activeChar = wrestlers.find((w) => w.id === turnOwnerId);
  const defenderChar = wrestlers.find((w) => w.id === defenderId);

  const movesById = useMemo(() => {
    const m: Record<string, T.Move> = {};
    for (const mv of engine.moves || []) m[mv.id] = mv;
    return m;
  }, [engine.moves]);

  const getLoadoutMoves = (char: T.Character) => {
    const ids = char.loadout || { attackIds: [], defenseIds: [], finisherIds: [], utilityIds: [] };
    return {
      ATTACK: (ids.attackIds || []).map((id) => movesById[id]).filter(Boolean),
      DEFENSE: (ids.defenseIds || []).map((id) => movesById[id]).filter(Boolean),
      FINISHER: (ids.finisherIds || []).map((id) => movesById[id]).filter(Boolean),
    };
  };
  const activeLoadout = activeChar ? getLoadoutMoves(activeChar) : { ATTACK: [], DEFENSE: [], FINISHER: [] };

  const isDefendingPhase = snap?.phase === "pick-defense" || snap?.expect === "defense";
  const allowedTabs = isDefendingPhase ? (["DEFENSE"] as const) : (["ATTACK", "FINISHER"] as const);
  const currentTabs = allowedTabs as unknown as string[];
  const userCanAct =
    !finished && !!turnOwnerId && isHuman(turnOwnerId) && snap?.phase !== "animating";

  const chooseMove = (moveId: string) => {
    if (!userCanAct) return;
    if (typeof engine.chooseMove === "function") engine.chooseMove(moveId);
    else if (typeof engine.pick === "function") (engine as any).pick(moveId);
  };

  /* ---------- nicer log formatting ---------- */

  const nameOf = (id?: string) => wrestlers.find((w) => w.id === id)?.nameEn || id || "Unknown";
  const colorName = (id?: string) =>
    id === wrestlers[0]?.id
      ? <span className="font-semibold text-indigo-600">{nameOf(id)}</span>
      : id === wrestlers[1]?.id
      ? <span className="font-semibold text-rose-600">{nameOf(id)}</span>
      : <span className="font-semibold">{nameOf(id)}</span>;

  const prettyLine = (entry: any, i: number) => {
    // If engine provided structured fields, use them; else parse text
    const t = String(entry?.text || "");
    const attackerIdGuess =
      (t.includes(wrestlers[0]?.id || "") && wrestlers[0]?.id) ||
      (t.includes(wrestlers[1]?.id || "") && wrestlers[1]?.id) ||
      snap?.attackerId;

    const defenderIdGuess =
      (t.includes(wrestlers[0]?.id || "") && wrestlers[0]?.id !== attackerIdGuess && wrestlers[0]?.id) ||
      (t.includes(wrestlers[1]?.id || "") && wrestlers[1]?.id !== attackerIdGuess && wrestlers[1]?.id) ||
      snap?.defenderId;

    // Replace raw ids with names for readability
    let text = t;
    for (const w of wrestlers) {
      if (!w) continue;
      const re = new RegExp(w.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
      text = text.replace(re, w.nameEn);
    }

    const icon = entry?.isHighlight ? "⚡" : "📝";

    return (
      <p key={`${entry?.turn || i}_${i}`} className={entry?.isHighlight ? "font-medium" : ""}>
        {entry?.turn != null ? (
          <span className="text-gray-500 mr-2">T{entry.turn}:</span>
        ) : null}
        <span className="mr-1">{icon}</span>
        {/* If we detected attacker/defender, color their names */}
        {attackerIdGuess || defenderIdGuess ? (
          <>
            {attackerIdGuess ? colorName(attackerIdGuess) : null}
            {" "}
            <span className="opacity-70">{isDefendingPhase ? "defends" : "attacks"}</span>
            {defenderIdGuess ? <> {" "} {colorName(defenderIdGuess)}</> : null}
            {": "}
          </>
        ) : null}
        <span className="whitespace-pre-wrap">{text}</span>
      </p>
    );
  };

  const liveLog = Array.isArray(snap?.log) && snap.log.length ? snap.log : match.log || [];

  /* ---------- Comments (avatars, narrator, image, edit/delete) ---------- */

  type LocalComment = any; // keeping it flexible with existing T.Comment
  const [cAuthor, setCAuthor] = useState<string>(wrestlers[0]?.id || "narrator");
  const [cText, setCText] = useState("");
  const [cImage, setCImage] = useState<string | undefined>(undefined);
  const cFileRef = useRef<HTMLInputElement | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editImage, setEditImage] = useState<string | undefined>(undefined);

  const authorOptions = [
    { value: "narrator", label: "Narrator" },
    ...wrestlers.map((w) => ({ value: w.id, label: w.nameEn })),
  ];

  const avatarFor = (authorVal: string) => {
    if (authorVal === "narrator") {
      return (
        <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs">
          ✷
        </div>
      );
    }
    const w = wrestlers.find((x) => x.id === authorVal);
    return w?.defaultImage ? (
      <img className="w-8 h-8 rounded-full object-cover" src={w.defaultImage} alt={w.nameEn} />
    ) : (
      <div className="w-8 h-8 rounded-full bg-gray-400" />
    );
  };

  const addComment = async () => {
    const newC: LocalComment = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorType: cAuthor === "narrator" ? "narrator" : "character",
      authorId: cAuthor === "narrator" ? undefined : cAuthor,
      authorName:
        cAuthor === "narrator" ? "Narrator" : wrestlers.find((w) => w.id === cAuthor)?.nameEn || "Unknown",
      text: cText.trim(),
      image: cImage,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const next = { ...match, comments: [...(match.comments || []), newC], updatedAt: new Date().toISOString() };
    await updateMatch(next);
    setCText("");
    setCImage(undefined);
  };

  const onUploadCommentImage = async (e: React.ChangeEvent<HTMLInputElement>, forEdit = false) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const dataUrl = await toDataUrl(f);
    if (forEdit) setEditImage(dataUrl);
    else setCImage(dataUrl);
    e.target.value = "";
  };

  const startEditComment = (c: LocalComment) => {
    setEditingId(c.id);
    setEditText(c.text || "");
    setEditImage(c.image);
  };
  const saveEditComment = async () => {
    if (!editingId) return;
    const list = (match.comments || []).map((c: any) =>
      c.id === editingId ? { ...c, text: editText, image: editImage, updatedAt: new Date().toISOString() } : c
    );
    await updateMatch({ ...match, comments: list, updatedAt: new Date().toISOString() });
    setEditingId(null);
    setEditText("");
    setEditImage(undefined);
  };
  const deleteComment = async (cid: string) => {
    const list = (match.comments || []).filter((c: any) => c.id !== cid);
    await updateMatch({ ...match, comments: list, updatedAt: new Date().toISOString() });
  };

  /* ---------- Story: AI + Manual ---------- */

  const generateAIStory = async () => {
    try {
      setIsGeneratingStory(true);
      const wrestlersList = wrestlers;
      const logText = (match.log || liveLog).map((l: any) => l.text).join("\n");
      const story = await generateMatchStory("", match.name, wrestlersList as any, logText);
      await updateMatch({ ...match, story, updatedAt: new Date().toISOString() });
      setStoryDraft(story);
    } catch (e) {
      console.error("Story gen failed", e);
      alert("Failed to generate story. Check console.");
    } finally {
      setIsGeneratingStory(false);
    }
  };

  /* ---------- Render ---------- */

  const CardWithWinner: React.FC<{ c: T.Character }> = ({ c }) => {
    const isWinner = finished && match.winnerId === c.id;
    return (
      <div className="relative">
        {isWinner && (
          <div className="absolute z-10 top-2 left-2 px-2 py-1 rounded bg-emerald-600 text-white text-xs font-semibold">
            Winner
          </div>
        )}
        <CharacterGalleryCard
          character={c}
          imageHeightClass="h-72"
          showThumbnails={false}
          imgClassName="object-contain"
        />
        <div className="mt-3 space-y-2">
          <Bar label="Health" value={snap?.health?.[c.id] ?? 100} />
          <Bar label="Stamina" value={snap?.stamina?.[c.id] ?? 100} />
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto p-8">
      {/* Header */}
      <div className="text-center mb-6">
        <h1 className="text-3xl font-bold">{match.name}</h1>
        <p className="text-gray-500">
          {match.type} • {match.gameMode}
        </p>
        {finished && match.winnerId && (
          <div className="mt-2 text-lg font-semibold text-emerald-600">
            Winner: {wrestlers.find((w) => w.id === match.winnerId)?.nameEn || "—"}
          </div>
        )}
      </div>

      {/* Wrestlers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {wrestlers.map((w) => (
          <Common.Card key={w.id} className="p-4">
            <CardWithWinner c={w} />
            <div className="mt-3 text-sm text-gray-500">
              W {w.matchesWon ?? 0} • L {w.matchesLost ?? 0}
              {control[w.id] === "human" ? (
                <span className="ml-2 inline-block px-2 py-0.5 text-xs rounded bg-indigo-600 text-white">
                  YOU
                </span>
              ) : (
                <span className="ml-2 inline-block px-2 py-0.5 text-xs rounded bg-gray-700 text-white">
                  CPU
                </span>
              )}
            </div>
          </Common.Card>
        ))}
      </div>

      {/* CPU vs CPU Controls */}
      {bothCpu && (
        <Common.Card className="p-4 mt-6">
          <h3 className="text-lg font-bold mb-2">CPU vs CPU Controls</h3>
          <div className="flex items-center gap-2">
            {!engine.isRunning ? (
              <Common.Button onClick={() => engine.start?.()}>Start</Common.Button>
            ) : (
              <Common.Button variant="secondary" onClick={() => engine.pause?.()}>
                Pause
              </Common.Button>
            )}
            <div className="ml-auto flex items-center gap-2">
              <span className="text-sm text-gray-500">Speed:</span>
              {[1, 2, 4].map((mul) => (
                <Common.Button key={mul} variant="ghost" onClick={() => engine.setSpeed?.(mul)}>
                  {mul}×
                </Common.Button>
              ))}
            </div>
          </div>
        </Common.Card>
      )}

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Move picker / Replay + Log */}
        <div className="lg:col-span-2">
          <Common.Card className="p-4">
            {!finished ? (
              <>
                <SectionTitle>Turn {snap?.turn ?? 1}</SectionTitle>
                <div className="text-sm text-gray-600 mb-3">
                  {activeChar ? (
                    <>
                      <span className="font-semibold">{activeChar.nameEn}</span>{" "}
                      {isDefendingPhase ? "is defending." : "is attacking."}{" "}
                      {isHuman(activeChar.id) ? (
                        <span className="text-indigo-600">It’s your turn.</span>
                      ) : (
                        <span className="text-gray-500">CPU is thinking…</span>
                      )}
                    </>
                  ) : (
                    "Preparing turn…"
                  )}
                </div>

                {userCanAct ? (
                  <>
                    <Tabs
                      tabs={currentTabs}
                      active={tab}
                      onChange={(t) => {
                        if (!currentTabs.includes(t)) return;
                        setTab(t as any);
                      }}
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {(activeLoadout[tab] || []).map((mv) => (
                        <MovePill key={mv.id} move={mv} onPick={() => chooseMove(mv.id)} />
                      ))}
                      {(activeLoadout[tab] || []).length === 0 && (
                        <div className="text-sm text-gray-500">No moves available in this category.</div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-gray-500">
                    {activeChar && !isHuman(activeChar.id)
                      ? "CPU is playing this turn."
                      : finished
                      ? "Match finished."
                      : "Waiting for current phase…"}
                  </div>
                )}
              </>
            ) : (
              <>
                <SectionTitle>Match Replay</SectionTitle>
                <div className="text-sm text-gray-600 mb-2">
                  This match is finished. Showing saved simulation log.
                </div>
              </>
            )}
          </Common.Card>

          {/* Log */}
          <Common.Card className="p-4 mt-4">
            <SectionTitle>Match Log</SectionTitle>
            <div className="h-80 overflow-y-auto bg-gray-50 dark:bg-gray-900/30 rounded p-3 space-y-1">
              {liveLog.length > 0 ? (
                liveLog.map((entry: any, i: number) => prettyLine(entry, i))
              ) : (
                <div className="text-gray-500">The match is about to begin…</div>
              )}
            </div>
          </Common.Card>
        </div>

        {/* Right: Controls + Story */}
        <div className="lg:col-span-1 space-y-4">
          {!finished && (
            <Common.Card className="p-4">
              <h3 className="text-lg font-bold mb-2">Actions</h3>
              <div className="space-y-2">
                <Common.Button className="w-full" onClick={() => navigate("/wrestling")}>
                  Back to Wrestling
                </Common.Button>
                {engine.isRunning ? (
                  <Common.Button className="w-full" variant="secondary" onClick={() => engine.pause?.()}>
                    Pause
                  </Common.Button>
                ) : (
                  <Common.Button className="w-full" onClick={() => engine.start?.()}>
                    Start / Resume
                  </Common.Button>
                )}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">Speed</span>
                  {[1, 2, 4].map((mul) => (
                    <Common.Button key={mul} variant="ghost" size="sm" onClick={() => engine.setSpeed?.(mul)}>
                      {mul}×
                    </Common.Button>
                  ))}
                </div>
              </div>
            </Common.Card>
          )}

          {/* Story: AI + Manual */}
          <Common.Card className="p-4">
            <h3 className="text-lg font-bold mb-2">Match Story</h3>
            {!storyEditing ? (
              <>
                {match.story ? (
                  <div className="prose dark:prose-invert max-w-none text-sm whitespace-pre-wrap mb-2">
                    {match.story}
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 mb-2">No story yet.</div>
                )}
                <div className="flex gap-2">
                  <Common.Button
                    variant="secondary"
                    onClick={() => {
                      setStoryDraft(match.story || "");
                      setStoryEditing(true);
                    }}
                  >
                    Edit
                  </Common.Button>
                  <Common.Button onClick={generateAIStory} disabled={isGeneratingStory || liveLog.length === 0}>
                    {isGeneratingStory ? "Generating…" : match.story ? "Regenerate (AI)" : "Generate (AI)"}
                  </Common.Button>
                </div>
              </>
            ) : (
              <>
                <textarea
                  className="w-full min-h-40 border rounded p-2 text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={storyDraft}
                  onChange={(e) => setStoryDraft(e.target.value)}
                />
                <div className="flex gap-2 mt-2">
                  <Common.Button
                    onClick={async () => {
                      await updateMatch({ ...match, story: storyDraft, updatedAt: new Date().toISOString() });
                      setStoryEditing(false);
                    }}
                  >
                    Save
                  </Common.Button>
                  <Common.Button variant="secondary" onClick={() => setStoryEditing(false)}>
                    Cancel
                  </Common.Button>
                </div>
              </>
            )}
          </Common.Card>
        </div>
      </div>

      {/* Comments */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Common.Card className="p-4">
            <SectionTitle>Comments</SectionTitle>

            {/* Existing comments */}
            <div className="space-y-3">
              {(match.comments || []).length === 0 && (
                <div className="text-sm text-gray-500">No comments yet. Be the first!</div>
              )}
              {(match.comments || []).map((c: any) => {
                const narrator = c.authorType === "narrator";
                const authorId = c.authorId as string | undefined;
                const authorName =
                  c.authorName ||
                  (authorId ? wrestlers.find((w) => w.id === authorId)?.nameEn : narrator ? "Narrator" : "User") ||
                  "User";
                const cls = narrator ? "bg-amber-50 dark:bg-amber-900/10" : "bg-white dark:bg-gray-900";
                return (
                  <div key={c.id} className={`border rounded p-3 ${cls} border-gray-200 dark:border-gray-800`}>
                    <div className="flex items-start gap-3">
                      {avatarFor(narrator ? "narrator" : authorId || "narrator")}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-semibold">{authorName}</div>
                          <div className="text-xs text-gray-500">
                            {new Date(c.updatedAt || c.createdAt).toLocaleString()}
                          </div>
                        </div>

                        {editingId === c.id ? (
                          <>
                            <textarea
                              className="w-full border rounded p-2 text-sm mt-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                            />
                            {editImage ? (
                              <img
                                src={editImage}
                                alt=""
                                className="mt-2 max-h-40 rounded border border-gray-200 dark:border-gray-800"
                              />
                            ) : null}
                            <div className="flex items-center gap-2 mt-2">
                              <Common.Button size="sm" onClick={saveEditComment}>
                                Save
                              </Common.Button>
                              <Common.Button size="sm" variant="secondary" onClick={() => setEditingId(null)}>
                                Cancel
                              </Common.Button>
                              <Common.Button
                                size="sm"
                                variant="ghost"
                                onClick={() => cFileRef.current?.click()}
                              >
                                {editImage ? "Replace Image" : "Add Image"}
                              </Common.Button>
                              <input
                                ref={cFileRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => onUploadCommentImage(e, true)}
                              />
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-sm whitespace-pre-wrap mt-1">{c.text}</div>
                            {c.image ? (
                              <img
                                src={c.image}
                                alt=""
                                className="mt-2 max-h-40 rounded border border-gray-200 dark:border-gray-800"
                              />
                            ) : null}
                            <div className="flex items-center gap-2 mt-2">
                              <Common.Button size="sm" variant="secondary" onClick={() => startEditComment(c)}>
                                Edit
                              </Common.Button>
                              <Common.Button size="sm" variant="ghost" onClick={() => deleteComment(c.id)}>
                                Delete
                              </Common.Button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add new comment */}
            <div className="mt-6 border-t border-gray-200 dark:border-gray-800 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <label className="block text-sm md:col-span-1">
                  <div className="mb-1">Author</div>
                  <select
                    className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                    value={cAuthor}
                    onChange={(e) => setCAuthor(e.target.value)}
                  >
                    {authorOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm md:col-span-3">
                  <div className="mb-1">Comment</div>
                  <textarea
                    className="w-full border rounded px-2 py-2 text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                    value={cText}
                    onChange={(e) => setCText(e.target.value)}
                    placeholder="Write your thoughts …"
                  />
                </label>
              </div>

              <div className="flex items-center gap-2 mt-2">
                {cImage ? (
                  <img
                    src={cImage}
                    alt=""
                    className="max-h-24 rounded border border-gray-200 dark:border-gray-800"
                  />
                ) : null}
                <Common.Button variant="ghost" onClick={() => cFileRef.current?.click()}>
                  {cImage ? "Replace Image" : "Attach Image"}
                </Common.Button>
                <input
                  ref={cFileRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => onUploadCommentImage(e, false)}
                  className="hidden"
                />
                <div className="ml-auto">
                  <Common.Button
                    onClick={addComment}
                    disabled={!cText.trim()}
                  >
                    Add Comment
                  </Common.Button>
                </div>
              </div>
            </div>
          </Common.Card>
        </div>
      </div>
    </div>
  );
};

export default MatchViewPage;
