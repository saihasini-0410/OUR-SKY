import { useEffect, useRef } from "react";
import { Terminal } from "lucide-react";
import { useTypewriter } from "../../hooks/useTypewriter";

interface TerminalLogProps {
  lines: string[];
  title?: string;
  active?: boolean;
}

/**
 * Monospace terminal log viewer with character-by-character typing animation
 * and blinking cyan cursor.
 */
export function TerminalLog({
  lines,
  title = "PIPELINE_TELEMETRY // STDOUT",
  active = false,
}: TerminalLogProps) {
  const { visibleLines, isTyping } = useTypewriter(lines);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [visibleLines]);

  return (
    <div className="terminal-log" role="log" aria-live="polite">
      <div className="terminal-log__header">
        <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
          <Terminal size={14} aria-hidden="true" />
          {title}
        </span>
        <span>{active || isTyping ? "STREAMING" : "IDLE"}</span>
      </div>

      <div ref={scrollRef} className="terminal-log__body">
        {visibleLines.map((line, index) => {
          const isLast = index === visibleLines.length - 1;
          return (
            <div key={index} className="terminal-log__line">
              <span className="terminal-log__prefix">&gt;</span>
              <span>{line}</span>
              {isLast && (active || isTyping) && (
                <span className="terminal-cursor" aria-hidden="true" />
              )}
            </div>
          );
        })}
        {visibleLines.length === 0 && (
          <div className="terminal-log__line">
            <span className="terminal-log__prefix">&gt;</span>
            <span>Awaiting telemetry...</span>
            {active && <span className="terminal-cursor" aria-hidden="true" />}
          </div>
        )}
      </div>
    </div>
  );
}
