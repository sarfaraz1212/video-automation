import { Suspense } from "react";

import type { Metadata } from "next";

import { Connections } from "./_components/connections";

export const metadata: Metadata = {
  title: "Connections",
};

export default function Page() {
  return (
    <Suspense>
      <Connections />
    </Suspense>
  );
}
