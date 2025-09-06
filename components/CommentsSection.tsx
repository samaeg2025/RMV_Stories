// rmv-stories/components/CommentsSection.tsx
import React, { useMemo, useState } from "react";
import { useData } from "../contexts/DataContext";
import * as T from "../types";

type CommentWithImage = T.Comment & { image?: string };

type Props = {
  /** Comments to render */
  comments: CommentWithImage[];

  /** Called when adding a comment. onAdd(text, author, imageDataUrl) */
  onAddComment?: (text: string, author?: string, imageDataUrl?: string) => void;

  /** Called when updating a comment. onUpdate(id, patch) */
  onUpdateComment?: (
    id: string,
    patch: Partial<Pick<CommentWithImage, "text" | "image">>
  ) => void;

  /** Called when deleting a comment. onDelete(id) */
  onDeleteComment?: (id: string) => void;

  /** Show the composer (Match page: true) */
  showComposer?: boolean;

  /** Optional: constrain authors (otherwise we use Narrator + all characters) */
  authorOptions?: string[];
};

const formatTime = (iso: string) => {
  try {
    const d = new Date(iso);
    return d.toLocaleString();
  } catch {
    return iso;
  }
};

const Avatar: React.FC<{ author: string | undefined }> = ({ author }) => {
  const { characters } = useData();
  if (!author) author = "?";
  const isNarrator = author.toLowerCase() === "narrator";

  if (isNarrator) {
    return (
      <div className="w-10 h-10 rounded-full bg-amber-400/90 dark:bg-amber-500/80 flex items-center justify-center text-lg">
        <span role="img" aria-label="Narrator">
          🎙️
        </span>
      </div>
    );
  }

  const c =
    characters.find((x) => x.nameEn?.toLowerCase() === author!.toLowerCase()) ||
    (characters as any[]).find((x) => x.name?.toLowerCase?.() === author!.toLowerCase?.()) ||
    characters.find((x) => x.id?.toLowerCase() === author!.toLowerCase());

  if (c?.defaultImage) {
    return (
      <img
        src={c.defaultImage}
        alt={author}
        className="w-10 h-10 rounded-full object-cover border border-black/10 dark:border-white/10"
      />
    );
  }

  const initials = author
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="w-10 h-10 rounded-full bg-gray-300 dark:bg-gray-700 flex items-center justify-center text-xs font-bold text-gray-700 dark:text-gray-200 select-none">
      {initials || "?"}
    </div>
  );
};

const ImageThumb: React.FC<{ src: string; alt?: string; onRemove?: () => void }> = ({
  src,
  alt,
  onRemove,
}) => (
  <div className="relative inline-block">
    <img
      src={src}
      alt={alt || "attachment"}
      className="mt-2 rounded border border-gray-200 dark:border-gray-700 max-h-40 object-contain"
    />
    {onRemove && (
      <button
        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-black/70 text-white text-xs"
        title="Remove image"
        onClick={onRemove}
        type="button"
      >
        ✕
      </button>
    )}
  </div>
);

const CommentsSection: React.FC<Props> = ({
  comments,
  onAddComment,
  onUpdateComment,
  onDeleteComment,
  showComposer = false,
  authorOptions,
}) => {
  const { characters } = useData();

  // ===== Composer state ======================================================
  const defaultAuthors = useMemo(
    () => ["Narrator", ...characters.map((c) => c.nameEn).filter(Boolean)],
    [characters]
  );
  const selectableAuthors = authorOptions?.length ? authorOptions : Array.from(new Set(defaultAuthors));

  const [author, setAuthor] = useState<string>("Narrator");
  const [text, setText] = useState<string>("");
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);

  const onPickImage = (file?: File | null) => {
    if (!file) {
      setImageDataUrl(undefined);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : undefined;
      setImageDataUrl(result);
    };
    reader.readAsDataURL(file);
  };

  const submitNew = () => {
    if (!onAddComment || !text.trim()) return;
    onAddComment(text.trim(), author, imageDataUrl);
    setText("");
    setImageDataUrl(undefined);
  };

  // ===== Inline edit state ===================================================
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>("");
  const [editingImage, setEditingImage] = useState<string | undefined>(undefined);

  const startEdit = (c: CommentWithImage) => {
    setEditingId(c.id);
    setEditingText(c.text);
    setEditingImage(c.image);
  };
  const cancelEdit = () => {
    setEditingId(null);
    setEditingText("");
    setEditingImage(undefined);
  };
  const saveEdit = () => {
    if (!editingId || !onUpdateComment) return;
    onUpdateComment(editingId, { text: editingText, image: editingImage });
    cancelEdit();
  };

  return (
    <div className="mt-8">
      <h3 className="text-xl font-bold mb-3">Comments</h3>

      {/* Composer */}
      {showComposer && onAddComment && (
        <div className="mb-4 p-3 border rounded-lg bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-2">
            <label className="text-sm text-gray-600 dark:text-gray-300">Comment as:</label>
            <select
              className="border rounded px-2 py-1 text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
            >
              {selectableAuthors.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <textarea
            className="w-full h-24 border rounded p-2 text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600"
            placeholder="Write a comment…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />

          {/* Upload */}
          <div className="mt-2 flex items-center justify-between gap-2">
            <label className="text-sm text-gray-600 dark:text-gray-300">
              Attach image (optional):
            </label>
            <input
              type="file"
              accept="image/*"
              className="text-sm"
              onChange={(e) => onPickImage(e.target.files?.[0])}
            />
          </div>

          {imageDataUrl && (
            <ImageThumb
              src={imageDataUrl}
              alt="preview"
              onRemove={() => setImageDataUrl(undefined)}
            />
          )}

          <button
            className="mt-3 w-full px-3 py-2 rounded bg-indigo-600 text-white disabled:opacity-50"
            onClick={submitNew}
            disabled={!text.trim()}
          >
            Post Comment
          </button>
        </div>
      )}

      {/* List */}
      <div className="space-y-3">
        {comments.length === 0 && (
          <p className="text-sm text-gray-500">No comments yet.</p>
        )}

        {comments.map((c) => {
          const isNarrator = (c.author || "").toLowerCase() === "narrator";
          const isEditing = editingId === c.id;

          return (
            <div
              key={c.id}
              className={`flex gap-3 p-3 rounded-lg border ${
                isNarrator
                  ? "bg-amber-50 dark:bg-amber-900/30 border-amber-200/60 dark:border-amber-700/50"
                  : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700"
              }`}
            >
              <Avatar author={c.author} />

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {c.author || "Unknown"}
                  </span>
                  <span className="text-xs text-gray-500">{formatTime(c.createdAt)}</span>

                  {/* Action buttons */}
                  {!isEditing && (onUpdateComment || onDeleteComment) && (
                    <div className="ml-auto flex items-center gap-2">
                      {onUpdateComment && (
                        <button
                          className="px-2 py-1 text-xs rounded border bg-white dark:bg-gray-800"
                          onClick={() => startEdit(c)}
                        >
                          Edit
                        </button>
                      )}
                      {onDeleteComment && (
                        <button
                          className="px-2 py-1 text-xs rounded border bg-white dark:bg-gray-800 text-red-600"
                          onClick={() => onDeleteComment(c.id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {!isEditing ? (
                  <>
                    <p className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap break-words mt-0.5">
                      {c.text}
                    </p>
                    {c.image && <ImageThumb src={c.image} alt="attachment" />}
                  </>
                ) : (
                  <div className="mt-2">
                    <textarea
                      className="w-full h-24 border rounded p-2 text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600"
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                    />
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <label className="text-sm text-gray-600 dark:text-gray-300">
                        Replace image:
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        className="text-sm"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return setEditingImage(undefined);
                          const r = new FileReader();
                          r.onload = () => {
                            setEditingImage(typeof r.result === "string" ? r.result : undefined);
                          };
                          r.readAsDataURL(f);
                        }}
                      />
                    </div>
                    {editingImage && (
                      <ImageThumb
                        src={editingImage}
                        alt="new attachment"
                        onRemove={() => setEditingImage(undefined)}
                      />
                    )}
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        className="px-3 py-1 rounded bg-indigo-600 text-white"
                        onClick={saveEdit}
                      >
                        Save
                      </button>
                      <button
                        className="px-3 py-1 rounded bg-gray-200 dark:bg-gray-800"
                        onClick={cancelEdit}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export { CommentsSection };
export default CommentsSection;
