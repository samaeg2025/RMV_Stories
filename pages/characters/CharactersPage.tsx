// rmv-stories/pages/characters/CharactersPage.tsx
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as Common from "../../components/common";
import { useData } from "../../contexts/DataContext";
import * as T from "../../types";

/** Tiny inline icons (no external deps) */
const IconPlus = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="18" height="18" {...props}><path fill="currentColor" d="M11 11V5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>
);
const IconEdit = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="16" height="16" {...props}><path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm18-11.5a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
);
const IconTrash = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="16" height="16" {...props}><path fill="currentColor" d="M6 7h12v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7zm3-4h6l1 1h4v2H4V4h4l1-1z"/></svg>
);
const IconChevron = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="18" height="18" {...props}><path fill="currentColor" d="M9 6l6 6-6 6"/></svg>
);

type CardProps = {
  character: T.Character;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

/** Inline card with arrow-only navigation; arrows DO NOT trigger card navigation */
const CharacterCard: React.FC<CardProps> = ({ character, onOpen, onEdit, onDelete }) => {
  const imgs = useMemo(() => {
    const list = [character.defaultImage, ...(character.images || [])].filter(Boolean) as string[];
    return list.length ? list : [""];
  }, [character.defaultImage, character.images]);

  const [idx, setIdx] = useState(0);
  const go = (next: number, e?: React.MouseEvent) => {
    e?.stopPropagation(); // prevent card click navigation
    if (!imgs.length) return;
    const n = ((next % imgs.length) + imgs.length) % imgs.length;
    setIdx(n);
  };

  const power = character.power ?? 50;

  return (
    <Common.Card
      className="overflow-hidden cursor-pointer transition hover:shadow-lg"
      onClick={onOpen}
    >
      <div className="relative h-56 bg-gray-100 dark:bg-gray-800">
        {imgs[idx] ? (
          <img
            src={imgs[idx]}
            alt={character.nameEn}
            className="w-full h-full object-cover"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">No Image</div>
        )}

        {/* Power badge on image */}
        <div className="absolute top-2 left-2">
          <span className="text-[11px] px-2 py-1 rounded-full text-white bg-gradient-to-br from-fuchsia-600 to-pink-600 shadow">
            PWR {power}
          </span>
        </div>

        {/* Arrow-only navigation (no thumbnails) */}
        {imgs.length > 1 && (
          <>
            <button
              onClick={(e) => go(idx - 1, e)}
              className="absolute inset-y-0 left-0 w-10 flex items-center justify-center bg-black/25 hover:bg-black/35 text-white"
              aria-label="Previous image"
            >
              <IconChevron style={{ transform: "rotate(180deg)" }} />
            </button>
            <button
              onClick={(e) => go(idx + 1, e)}
              className="absolute inset-y-0 right-0 w-10 flex items-center justify-center bg-black/25 hover:bg-black/35 text-white"
              aria-label="Next image"
            >
              <IconChevron />
            </button>
          </>
        )}
      </div>

      <div className="p-3">
        <div className="flex items-start justify-between">
          <div>
            <div className="font-semibold">{character.nameEn}</div>
            <div className="text-xs text-gray-500">W {character.matchesWon ?? 0} • L {character.matchesLost ?? 0}</div>
          </div>
          <div className="flex items-center gap-1">
            <Common.Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              title="Edit"
              className="px-2 py-1"
            >
              <IconEdit />
            </Common.Button>
            <Common.Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title="Delete"
              className="px-2 py-1"
            >
              <IconTrash />
            </Common.Button>
          </div>
        </div>
      </div>
    </Common.Card>
  );
};

const CharactersPage: React.FC = () => {
  const navigate = useNavigate();
  const { characters, deleteCharacter, ready } = useData();

  const roster = useMemo(
    () => [...characters].sort((a, b) => (a.nameEn || "").localeCompare(b.nameEn || "")),
    [characters]
  );

  if (!ready) {
    return <div className="p-8 text-center">Loading...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-8">
      {/* Header with Create New Character */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Characters</h1>
          <p className="text-gray-500">Manage your roster.</p>
        </div>
        <Common.Button onClick={() => navigate("/characters/new")}>
          <span className="flex items-center gap-2">
            <IconPlus />
            Create New Character
          </span>
        </Common.Button>
      </div>

      {/* Grid */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {roster.length === 0 && (
          <Common.Card className="p-6">
            <div className="text-gray-500 text-sm">No characters yet. Create your first one.</div>
          </Common.Card>
        )}

        {roster.map((c) => (
          <CharacterCard
            key={c.id}
            character={c}
            onOpen={() => navigate(`/characters/${c.id}`)}
            onEdit={() => navigate(`/characters/${c.id}/edit`)}
            onDelete={() => {
              if (confirm(`Delete ${c.nameEn}?`)) deleteCharacter(c.id);
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default CharactersPage;
