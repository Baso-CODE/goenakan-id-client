"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { enhanceStoryContent } from "./enhanceStoryContent";
import styles from "./success-story-content.module.css";

interface Props {
  html: string;
  isEn: boolean;
  variant: "side" | "main";
}

/** The HTML is the same editorial content already returned by the story API. */
export default function SuccessStoryRichContent({ html, isEn, variant }: Props) {
  const root = useRef<HTMLDivElement>(null);
  // Keep React from replacing the enhanced nodes on unrelated re-renders.
  const markup = useMemo(() => ({ __html: html }), [html]);

  useLayoutEffect(() => {
    if (root.current) enhanceStoryContent(root.current, isEn);
  }, [html, isEn]);

  return (
    <div
      ref={root}
      className={`${styles.rich} ${variant === "main" ? styles.main : styles.side}`}
      dangerouslySetInnerHTML={markup}
    />
  );
}
