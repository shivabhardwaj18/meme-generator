"use client";

import { id } from "@instantdb/react";
import { useEffect, useRef } from "react";
import { db } from "@/lib/db";
import { MagicCodeAuth } from "@/components/MagicCodeAuth";
import { MemeEditor } from "@/components/MemeEditor";
import { MemeFeed } from "@/components/MemeFeed";

export function HomeClient() {
  const bootstrapAttempted = useRef<string | null>(null);
  const { isLoading: authLoading, user } = db.useAuth();
  const { isLoading: profileLoading, data } = db.useQuery(
    user
      ? {
          profiles: {
            $: { where: { "$user.id": user.id } },
          },
        }
      : null
  );

  useEffect(() => {
    if (!user?.id) {
      bootstrapAttempted.current = null;
      return;
    }
    if (profileLoading || !data) return;
    const profiles = data.profiles ?? [];
    if (profiles.length > 0) return;
    if (bootstrapAttempted.current === user.id) return;
    bootstrapAttempted.current = user.id;
    const profileId = id();
    void db.transact([
      db.tx.profiles[profileId].update({
        displayName: user.email?.split("@")[0] ?? "creator",
        createdAt: Date.now(),
      }),
      db.tx.profiles[profileId].link({ $user: user.id }),
    ]).catch(() => {
      bootstrapAttempted.current = null;
    });
  }, [user, profileLoading, data]);

  const profileId = data?.profiles?.[0]?.id;

  return (
    <>
      <header className="topbar">
        <div className="topbar__inner">
          <div className="brand">
            <span className="brand__dot" aria-hidden="true" />
            <span className="brand__name">Capsule</span>
            <span className="brand__tag">Next.js + InstantDB</span>
          </div>
          <p className="topbar__blurb">
            Template → type → publish. Sign in with email code to post and
            upvote.
          </p>
          <div className="topbar__actions">
            {authLoading ? (
              <span className="auth-email">…</span>
            ) : (
              <MagicCodeAuth />
            )}
          </div>
        </div>
      </header>

      <div className="page page--stack">
        <div className="page__editor">
          <MemeEditor userId={user?.id} profileId={profileId} />
        </div>
        <MemeFeed userId={user?.id} profileId={profileId} />
      </div>
    </>
  );
}
