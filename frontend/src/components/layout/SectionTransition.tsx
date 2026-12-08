import type { ReactNode } from "react";

interface SectionTransitionProps {
  sectionKey: string;
  children: ReactNode;
}

/**
 * Smooth entrance wrapper when transitioning between application sections.
 */
export function SectionTransition({ sectionKey, children }: SectionTransitionProps) {
  return (
    <section key={sectionKey} className="section-transition">
      {children}
    </section>
  );
}
