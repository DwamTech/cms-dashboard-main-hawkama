"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button, InlineError } from "@/shared/components/ui";
import { updateGalleryPublicationAction } from "../../application/gallery-media.actions";

export function GalleryPublicationControl({ id, published }: { id: number; published: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function toggle() {
    setError("");
    startTransition(async () => {
      const result = await updateGalleryPublicationAction(id, !published);
      if (result.success) router.refresh();
      else setError(result.message);
    });
  }

  return (
    <>
      <Button variant="secondary" type="button" disabled={pending} onClick={toggle}>
        {published ? "تحويل إلى مسودة" : "نشر"}
      </Button>
      {error && <InlineError>{error}</InlineError>}
    </>
  );
}
