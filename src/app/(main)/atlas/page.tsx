"use client";

import dynamic from "next/dynamic";
import { Spinner } from "@/components/ui";

// Atlas reads the clock, localStorage and the browser's location, so it only renders in the browser.
const AtlasApp = dynamic(() => import("@/components/atlas/atlas-app"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a14]">
      <Spinner />
    </div>
  ),
});

export default function AtlasPage() {
  return <AtlasApp />;
}
