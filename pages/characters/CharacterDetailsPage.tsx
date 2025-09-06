// rmv-stories/pages/characters/CharacterDetailsPage.tsx
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import * as T from "../../types";
import * as Common from "../../components/common";
import { useData } from "../../contexts/DataContext";
import NotFoundPage from "../common/NotFoundPage";
import CharacterGalleryCard from "../../components/characters/CharacterGalleryCard";

const StatChip: React.FC<{ label: string; value: string | number; tone?: "default" | "win" | "loss" }> = ({
  label,
  value,
  tone = "default",
}) => {
  const toneCls =
    tone === "win"
      ? "bg-emerald-600 text-white"
      : tone === "loss"
      ? "bg-rose-600 text-white"
      : "bg-gray-200 dark:bg-gray-800";
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded ${toneCls}`}>
      <span className="opacity-80">{label}</span>
      <strong>{value}</strong>
    </span>
  );
};

const CharacterDetailsPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getCharacter } = useData();
  const [character, setCharacter] = useState<T.Character | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      setLoading(true);
      getCharacter(id).then((c) => {
        setCharacter(c);
        setLoading(false);
      });
    } else {
        setCharacter(null);
        setLoading(false);
    }
  }, [id, getCharacter]);

  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (!character) return <NotFoundPage message="Character not found." />;

  return (
    <div className="max-w-6xl mx-auto p-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{character.nameEn}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <StatChip label="Power" value={character.power ?? 50} />
            <StatChip label="Wins" value={character.matchesWon ?? 0} tone="win" />
            <StatChip label="Losses" value={character.matchesLost ?? 0} tone="loss" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Common.Button variant="secondary" onClick={() => navigate("/characters")}>
            Back
          </Common.Button>
          <Common.Button onClick={() => navigate(`/characters/${character.id}/edit`)}>
            Edit Loadout
          </Common.Button>
        </div>
      </div>

      {/* Profile / Gallery */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <CharacterGalleryCard
          character={character}
          showThumbnails={true}
          className="hover:shadow-lg transition"
          footer={
            <div className="text-sm text-gray-500">
              ID: <span className="font-mono">{character.id}</span>
            </div>
          }
          imageHeightClass="h-80"
        />

        <Common.Card className="p-6">
          <h2 className="text-lg font-bold mb-2">About</h2>
          {character.bio ? (
            <p className="text-sm leading-relaxed">{character.bio}</p>
          ) : (
            <p className="text-sm text-gray-500">No bio yet.</p>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="border rounded p-3">
              <div className="opacity-60 text-xs">Overall</div>
              <div className="text-xl font-semibold">{character.power ?? 50}</div>
            </div>
            <div className="border rounded p-3">
              <div className="opacity-60 text-xs">Record</div>
              <div className="text-xl font-semibold">
                {character.matchesWon ?? 0}–{character.matchesLost ?? 0}
              </div>
            </div>
          </div>
        </Common.Card>
      </div>

      <div className="mt-8">
        <Common.Card className="p-6">
          <h2 className="text-lg font-bold mb-2">Recent Matches</h2>
          <p className="text-sm text-gray-500">Coming soon.</p>
        </Common.Card>
      </div>
    </div>
  );
};

export default CharacterDetailsPage;
