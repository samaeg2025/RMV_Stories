// rmv-stories/pages/wrestling/WrestlingHomePage.tsx
import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import * as Common from "../../components/common";
import { useData } from "../../contexts/DataContext";
import * as T from "../../types";

const Badge: React.FC<{ tone?: "ok" | "warn" | "neutral"; children: React.ReactNode }> = ({
  tone = "neutral",
  children,
}) => {
  const cls =
    tone === "ok"
      ? "bg-emerald-600 text-white"
      : tone === "warn"
      ? "bg-amber-600 text-white"
      : "bg-gray-800 text-white";
  return <span className={`text-xs px-2 py-1 rounded ${cls}`}>{children}</span>;
};

const ImgBox: React.FC<{ src?: string; alt: string; right?: boolean }> = ({ src, alt, right }) => (
  <div
    className={`w-1/2 h-full flex items-center justify-center ${
      right ? "" : "border-r border-gray-200 dark:border-gray-800"
    }`}
  >
    {src ? (
      <img src={src} alt={alt} className="max-h-full max-w-full object-contain" />
    ) : (
      <div className="w-20 h-20 rounded-full bg-gray-200 dark:bg-gray-700" />
    )}
  </div>
);

const formatWhen = (iso?: string) => {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleString();
  } catch {
    return iso;
  }
};

const WrestlingHomePage: React.FC = () => {
  const navigate = useNavigate();
  const { matches, characters } = useData();

  const list = useMemo(() => {
    const arr = [...matches];
    // newest first by updatedAt / createdAt
    arr.sort((a, b) => {
      const A = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const B = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return B - A;
    });
    return arr;
  }, [matches]);

  const getChars = (m: T.Match) => {
    const [id1, id2] = (m.wrestlerIds || []).slice(0, 2);
    const c1 = characters.find((c) => c.id === id1);
    const c2 = characters.find((c) => c.id === id2);
    return [c1, c2] as (T.Character | undefined)[];
  };

  return (
    <div className="max-w-7xl mx-auto p-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Wrestling</h1>
          <p className="text-gray-500">Create matches and replay completed bouts.</p>
        </div>
        <div className="flex items-center gap-2">
          <Common.Button onClick={() => navigate("/wrestling/create")}>Create Match</Common.Button>
        </div>
      </div>

      {/* Matches */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {list.map((m) => {
          const [c1, c2] = getChars(m);
          const title = `${c1?.nameEn || "Unknown"} vs ${c2?.nameEn || "Unknown"}`;

          const statusTone =
            m.status === "finished" ? "ok" : m.status === "active" ? "warn" : "neutral";
          const statusLabel =
            m.status === "finished" ? "Finished" : m.status === "active" ? "In Progress" : "New";

          return (
            <Common.Card
              key={m.id}
              className="p-0 overflow-hidden cursor-pointer hover:shadow-lg transition"
              onClick={() => navigate(`/wrestling/matches/${m.id}`)}
            >
              {/* Dual images */}
              <div className="relative h-40 bg-gray-100 dark:bg-gray-900 flex">
                <ImgBox src={c1?.defaultImage} alt={c1?.nameEn || "Wrestler A"} />
                <ImgBox src={c2?.defaultImage} alt={c2?.nameEn || "Wrestler B"} right />

                {/* Status badge */}
                <div className="absolute top-2 right-2">
                  <Badge tone={statusTone as any}>{statusLabel}</Badge>
                </div>
              </div>

              {/* Body */}
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold truncate">{title}</h3>
                  {m.gameMode ? (
                    <span className="text-xs px-2 py-1 rounded bg-gray-200 dark:bg-gray-800">
                      {m.gameMode}
                    </span>
                  ) : null}
                </div>
                <div className="mt-1 text-sm text-gray-500 truncate">
                  {m.type || "Exhibition"} • Updated {formatWhen(m.updatedAt || m.createdAt)}
                </div>

                {/* Footer bits */}
                <div className="mt-3 flex items-center justify-between">
                  <div className="text-xs text-gray-500">
                    {c1 ? `W ${c1.matchesWon ?? 0} • L ${c1.matchesLost ?? 0}` : "—"}
                    <span className="mx-2">|</span>
                    {c2 ? `W ${c2.matchesWon ?? 0} • L ${c2.matchesLost ?? 0}` : "—"}
                  </div>
                  <div className="flex items-center gap-2">
                    <Common.Button
                      variant="secondary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/wrestling/matches/${m.id}`);
                      }}
                    >
                      {m.status === "finished" ? "View" : "Open"}
                    </Common.Button>
                  </div>
                </div>
              </div>
            </Common.Card>
          );
        })}

        {list.length === 0 && (
          <Common.Card className="p-8 text-center text-gray-500">
            No matches yet. Click <span className="font-semibold">Create Match</span> to start one.
          </Common.Card>
        )}
      </div>
    </div>
  );
};

export default WrestlingHomePage;
