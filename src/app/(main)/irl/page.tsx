"use client";

import dynamic from "next/dynamic";
import { Spinner } from "@/components/ui";

// IRL reads the clock and localStorage, so it only renders in the browser.
const IrlApp = dynamic(() => import("@/components/irl/irl-app"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Spinner />
    </div>
  ),
});

export default function IrlPage() {
  return <IrlApp />;
}
