import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "./useReducedMotion";

/**
 * Incrementally reveals an array of terminal log lines character-by-character.
 * Appending new lines continues from the current line without restarting prior lines.
 */
export function useTypewriter(
  lines: string[],
  charIntervalMs = 14
): { visibleLines: string[]; isTyping: boolean } {
  const prefersReducedMotion = useReducedMotion();
  const joinedTarget = useMemo(() => lines.join("\n"), [lines]);
  const [charCount, setCharCount] = useState<number>(0);

  useEffect(() => {
    if (prefersReducedMotion) {
      setCharCount(joinedTarget.length);
      return;
    }

    if (joinedTarget.length === 0) {
      setCharCount(0);
      return;
    }

    if (charCount > joinedTarget.length) {
      setCharCount(0);
      return;
    }

    if (charCount >= joinedTarget.length) {
      return;
    }

    const timer = window.setTimeout(() => {
      // Advance 2 chars per tick for crisp, readable terminal speed.
      setCharCount((prev) => Math.min(joinedTarget.length, prev + 2));
    }, charIntervalMs);

    return () => window.clearTimeout(timer);
  }, [charCount, charIntervalMs, joinedTarget, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return { visibleLines: lines, isTyping: false };
  }

  const sliced = joinedTarget.slice(0, charCount);
  const visibleLines = sliced ? sliced.split("\n") : [];
  const isTyping = charCount < joinedTarget.length;

  return { visibleLines, isTyping };
}
