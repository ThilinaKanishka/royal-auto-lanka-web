"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { FrameSequence, pickFrameSet, type FrameManifest } from "@/lib/frameSequence";

export type SequenceStatus = "loading" | "ready" | "missing";

/**
 * Connects a <canvas> to the frames described by `manifest`.
 * A null manifest means the video has not been added yet: status "missing".
 */
export function useFrameSequence(
  manifest: FrameManifest | null,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  options?: { focusX?: number; focusY?: number; enabled?: boolean },
) {
  const [loaded, setLoaded] = useState(false);
  const seqRef = useRef<FrameSequence | null>(null);
  const progressRef = useRef(0);
  const enabled = options?.enabled ?? true;
  const focusX = options?.focusX;
  const focusY = options?.focusY;

  useEffect(() => {
    if (!manifest || !enabled || !canvasRef.current) return;
    let cancelled = false;
    const seq = new FrameSequence(canvasRef.current, manifest, pickFrameSet(), { focusX, focusY });
    seqRef.current = seq;
    seq.setProgress(progressRef.current);
    seq.loadFirst().then(() => {
      if (cancelled) return;
      setLoaded(true);
      seq.loadAll();
    });
    return () => {
      cancelled = true;
      seq.dispose();
      seqRef.current = null;
    };
  }, [manifest, canvasRef, enabled, focusX, focusY]);

  /** Call from a scroll animation with a value between 0 and 1. */
  const setProgress = useCallback((p: number) => {
    progressRef.current = p;
    seqRef.current?.setProgress(p);
  }, []);

  const status: SequenceStatus = !manifest ? "missing" : loaded ? "ready" : "loading";
  return { status, setProgress };
}
