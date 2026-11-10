"use client";

import { useState } from "react";
import Link from "next/link";
import { MessagesTab } from "@/components/agency/tabs/MessagesTab";

interface Creator {
  creator_id: string;
  creator_user_id: string;
  creator_name: string;
  username: string;
}

export function AgencyMessagesPage({ creators, initialCreatorId }: {
  creators: Creator[];
  initialCreatorId?: string;
}) {
  const defaultCreatorId = creators.some((creator) => creator.creator_user_id === initialCreatorId)
    ? initialCreatorId
    : creators[0]?.creator_user_id;
  const [selectedCreatorId, setSelectedCreatorId] = useState(defaultCreatorId ?? "");
  const selectedCreator = creators.find((creator) => creator.creator_user_id === selectedCreatorId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-pink-400">Agency inbox</p>
          <h1 className="mt-1 text-3xl font-black text-white">Messages</h1>
          <p className="mt-1 text-sm text-zinc-400">Manage conversations for your creators.</p>
        </div>

        {creators.length > 0 && (
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-zinc-400">
            Messaging as
            <select
              value={selectedCreatorId}
              onChange={(event) => setSelectedCreatorId(event.target.value)}
              className="min-w-56 rounded-lg border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-pink-500/60"
            >
              {creators.map((creator) => (
                <option key={creator.creator_user_id} value={creator.creator_user_id}>
                  {creator.creator_name} @{creator.username}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {selectedCreator ? (
        <MessagesTab creatorUserId={selectedCreator.creator_user_id} />
      ) : (
        <div className="rounded-xl border border-white/8 bg-zinc-900/60 px-6 py-16 text-center">
          <p className="text-lg font-semibold text-white">No creators assigned</p>
          <p className="mt-2 text-sm text-zinc-400">Assign a creator to your agency before managing messages.</p>
          <Link
            href="/dashboard/agency/creators"
            className="mt-5 inline-flex rounded-lg bg-pink-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pink-600"
          >
            View creators
          </Link>
        </div>
      )}
    </div>
  );
}