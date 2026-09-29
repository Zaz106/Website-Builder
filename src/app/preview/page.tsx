import { PreviewApp } from "@/editor/preview/PreviewApp";
import { Suspense } from "react";

export const metadata = { title: "Preview · Luxe Web Builder" };

export default function Preview() {
  return (
    <Suspense>
      <PreviewApp />
    </Suspense>
  );
}
