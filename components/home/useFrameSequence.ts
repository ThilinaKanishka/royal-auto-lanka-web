"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { FrameSequence, loadManifest, pickFrameSet, type FrameManifest } from "@/lib/frameSequence";

export type SequenceStatus = "loading" | "ready" | "missing";

/**
 * Connects a <canvas> to /public/frames/<name>/.
 * status "missing" means the video has not been added yet: show the placeholder.
 */
export function useFrameSequence(
  name: string,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  options?: { focusX?: number; focusY?: number; enabled?: boolean },
) {
  const [status, setStatus] = useState<SequenceStatus>("loading");
  const [manifest, setManifest] = useState<FrameManifest | null>(null);
  const seqRef = useRef<FrameSequence | null>(null);
  const progressRef = useRef(0);
  const enabled = options?.enabled ?? true;
  const focusX = options?.focusX;
  const focusY = options?.focusY;

  useEffect(() => {
    let cancelled = false;
    loadManifest(name).then(async (m) => {
      if (cancelled) return;
      setManifest(m);
      if (!m) return setStatus("missing");
      if (!enabled || !canvasRef.current) return setStatus("ready");

      const seq = new FrameSequence(canvasRef.current, m, pickFrameSet(), { focusX, focusY });
      seqRef.current = seq;
      seq.setProgress(progressRef.current);
      await seq.loadFirst();
      if (cancelled) return;
      setStatus("ready");
      seq.loadAll();
    });
    return () => {
      cancelled = true;
      seqRef.current?.dispose();
      seqRef.current = null;
    };
  }, [name, canvasRef, enabled, focusX, focusY]);

  /** Call from a ScrollTrigger update with a value between 0 and 1. */
  const setProgress = useCallback((p: number) => {
    progressRef.current = p;
    seqRef.current?.setProgress(p);
  }, []);

  return { status, manifest, setProgress };
}
