"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Loading from "./icons/Loading";

interface Pool {
    carpoolID: string;
    createCarpoolData: CreateCarpoolData;
}

interface Membership {
    userData: { carpools: { carpoolId: string }[] };
}

async function loadRows<T>(url: string, signal: AbortSignal): Promise<T[]> {
    const response = await fetch(url, { signal });
    const data = await response.json();
    // The current API represents an empty pool query as a specific 500 response.
    if (response.status === 500 && data.error === "Failure with GET create-carpool-data") return [];
    if (!response.ok || !Array.isArray(data.createCarpoolData)) throw new Error("Unable to load carpools");
    return data.createCarpoolData;
}

async function loadPools(userId: string, signal: AbortSignal) {
    const [owned, memberships] = await Promise.all([
        loadRows<Pool>(`/api/create-carpool-data?creatorId=${encodeURIComponent(userId)}`, signal),
        loadRows<Membership | null>(`/api/join-carpool-data?userId=${encodeURIComponent(userId)}`, signal),
    ]);
    const joined = new Set(memberships[0]?.userData?.carpools?.map(pool => pool.carpoolId));
    owned.forEach(pool => joined.delete(pool.carpoolID));
    const details = await Promise.all(Array.from(joined, id =>
        loadRows<Pool>(`/api/create-carpool-data?carpoolId=${encodeURIComponent(id)}`, signal)
    ));
    return [
        ...owned.map(pool => ({ ...pool, isOwner: true })),
        ...details.flat().map(pool => ({ ...pool, isOwner: false })),
    ];
}

export default function Carpools({ userId }: { userId: string }) {
    const [pools, setPools] = useState<Awaited<ReturnType<typeof loadPools>>>();
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        setFailed(false);
        setPools(undefined);
        loadPools(userId, controller.signal).then(
            data => { if (!controller.signal.aborted) setPools(data); },
            () => { if (!controller.signal.aborted) setFailed(true); }
        );
        return () => controller.abort();
    }, [userId]);

    return (
        <main className="w-full max-w-6xl flex-1 px-gutter py-8 sm:py-12">
            <h1 className="page-title mb-7">Carpools</h1>
            <div className="grid items-start gap-6 md:grid-cols-[3fr_2fr]">
                <section className="panel min-w-0">
                    <h2 className="mb-5 text-xl font-semibold">My carpools</h2>
                    {failed ? (
                        <p role="alert">We couldn’t load your carpools. Refresh the page to try again.</p>
                    ) : !pools ? (
                        <div className="flex justify-center py-8"><Loading /></div>
                    ) : pools.length === 0 ? (
                        <div className="rounded-control bg-mist px-4 py-10 text-center">
                            <p className="font-semibold">No carpools yet</p>
                            <p className="mt-1 text-sm text-gray">Join with a code or create a carpool for your group.</p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-line">
                            {pools.map((pool, index) => (
                                <li key={pool.carpoolID}>
                                    <Link className="flex items-center gap-3 rounded-control px-2 py-4 hover:bg-mist"
                                        href={`/pool-info/${index}?carpoolId=${encodeURIComponent(pool.carpoolID)}&newPool=${pool.isOwner}`}>
                                        <span className="flex-1 break-words font-medium">{pool.createCarpoolData.carpoolName}</span>
                                        {pool.isOwner && <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-brand">Owner</span>}
                                        <span aria-hidden className="text-xl text-brand">→</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
                <div className="grid gap-5">
                    <section className="panel">
                        <h2 className="text-xl font-semibold">Create a carpool</h2>
                        <p className="mb-5 mt-2 text-gray">Set the destination and schedule, then share your join code.</p>
                        <Link href="/create-carpool" className="action">Create a carpool</Link>
                    </section>
                    <section className="panel">
                        <h2 className="text-xl font-semibold">Join a carpool</h2>
                        <p className="mb-5 mt-2 text-gray">Use the six-character code from your organizer.</p>
                        <Link href="/join-carpool" className="action">Join a carpool</Link>
                    </section>
                </div>
            </div>
        </main>
    );
}
