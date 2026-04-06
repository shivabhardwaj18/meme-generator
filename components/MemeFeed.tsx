"use client";

import { id } from "@instantdb/react";
import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/db";

type MemeFeedProps = {
  userId: string | undefined;
  profileId: string | undefined;
};

function formatTime(iso: string | number | Date) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

type FullscreenMeme = { url: string; alt: string };

export function MemeFeed({ userId, profileId }: MemeFeedProps) {
  const [fullscreenMeme, setFullscreenMeme] = useState<FullscreenMeme | null>(
    null
  );

  useEffect(() => {
    if (!fullscreenMeme) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreenMeme(null);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [fullscreenMeme]);

  const { isLoading, error, data } = db.useQuery({
    memes: {
      $: { order: { createdAt: "desc" } },
      author: {},
      image: {},
      upvotes: {
        voter: {},
      },
    },
  });

  const memes = data?.memes;

  const sorted = useMemo(() => {
    if (!memes) return [];
    return [...memes];
  }, [memes]);

  const toggleUpvote = async (memeId: string, existingUpvoteId?: string) => {
    if (!userId || !profileId) {
      alert("Sign in to upvote.");
      return;
    }
    try {
      if (existingUpvoteId) {
        await db.transact(db.tx.upvotes[existingUpvoteId].delete());
        return;
      }
      const upvoteId = id();
      const dedupeKey = `${userId}:${memeId}`;
      await db.transact([
        db.tx.upvotes[upvoteId].update({
          dedupeKey,
          createdAt: Date.now(),
        }),
        db.tx.upvotes[upvoteId].link({ meme: memeId, voter: profileId }),
      ]);
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "body" in e
          ? String((e as { body?: { message?: string } }).body?.message)
          : e instanceof Error
            ? e.message
            : "Upvote failed";
      alert(msg);
    }
  };

  return (
    <>
    <section className="feed-section sheet" aria-label="Community memes">
      <h2 className="sheet__title">
        <span className="sheet__num">★</span> Community feed
      </h2>
      {isLoading && <p className="feed-empty">Loading memes…</p>}
      {error && (
        <p className="feed-empty" role="alert">
          {error.message}
        </p>
      )}
      {!isLoading && !error && sorted.length === 0 && (
        <p className="feed-empty">No memes yet. Be the first to publish.</p>
      )}
      {!isLoading && !error && sorted.length > 0 && (
        <div className="feed-grid">
          {sorted.map((meme) => {
            const imgUrl = meme.image?.url;
            const authorName =
              meme.author?.displayName ?? meme.author?.id ?? "Unknown";
            const count = meme.upvotes?.length ?? 0;
            const myUpvote = profileId
              ? meme.upvotes?.find((u) => u.voter?.id === profileId)
              : undefined;
            return (
              <article key={meme.id} className="feed-card">
                {imgUrl ? (
                  <button
                    type="button"
                    className="feed-card__img-btn"
                    aria-label={`View ${meme.title || "meme"} full screen`}
                    onClick={() =>
                      setFullscreenMeme({
                        url: imgUrl,
                        alt: meme.title || "Meme",
                      })
                    }
                  >
                    <img
                      className="feed-card__img"
                      src={imgUrl}
                      alt=""
                      draggable={false}
                    />
                  </button>
                ) : (
                  <div className="feed-card__img" />
                )}
                <div className="feed-card__body">
                  <div className="feed-card__meta">
                    <strong>{authorName}</strong>
                    <br />
                    {formatTime(meme.createdAt)}
                  </div>
                  <div className="feed-card__actions">
                    <button
                      type="button"
                      className={`btn-upvote${myUpvote ? " is-on" : ""}`}
                      onClick={() =>
                        void toggleUpvote(meme.id, myUpvote?.id)
                      }
                    >
                      ▲ {count}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>

    {fullscreenMeme && (
      <div
        className="meme-fullscreen"
        role="dialog"
        aria-modal="true"
        aria-label="Meme full screen"
      >
        <button
          type="button"
          className="meme-fullscreen__backdrop"
          aria-label="Close full screen"
          onClick={() => setFullscreenMeme(null)}
        />
        <img
          className="meme-fullscreen__img"
          src={fullscreenMeme.url}
          alt={fullscreenMeme.alt}
        />
        <button
          type="button"
          className="meme-fullscreen__close"
          aria-label="Close"
          onClick={() => setFullscreenMeme(null)}
        >
          ×
        </button>
      </div>
    )}
    </>
  );
}
