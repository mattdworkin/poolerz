"use client";

import dynamic from "next/dynamic";
import Loading from "./icons/Loading";

export default dynamic(() => import("./calendar-view"), {
    ssr: false,
    loading: () => <div className="flex justify-center py-12"><Loading /></div>,
});
