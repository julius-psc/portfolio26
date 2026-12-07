import { useRef, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useApprovalQueue } from "../../hooks/useApprovalQueue";
import type { UseApprovalQueueOptions, Meter } from "../../types";
import { QueueItemExpanded } from "./QueueItemExpanded";

type Props = UseApprovalQueueOptions & { isLoading?: boolean; meter?: Meter };

export function ApprovalQueue({
  requests,
  onApprove,
  onDeny,
  onModify,
  resolveDelayMs,
  isLoading = false,
  meter,
}: Props) {
  const {
    items,
    activeId,
    setActiveId,
    statuses,
    pendingValue,
    setPendingValue,
    approve,
    deny,
    modify,
  } = useApprovalQueue({ requests, onApprove, onDeny, onModify, resolveDelayMs });

  const pendingIdRef = useRef<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  function handleClick(id: string) {
    if (id === activeId) return;
    if (activeId === null) {
      // Mid-collapse: retarget; handleCollapseComplete opens it when the collapse lands.
      if (pendingIdRef.current !== null) {
        pendingIdRef.current = id;
        return;
      }
      setActiveId(id);
    } else {
      pendingIdRef.current = id;
      setActiveId(null);
    }
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement) return;
      // Only while the queue is in use (pointer over it, or focus inside it) —
      // otherwise it would swallow the page's arrow-key scrolling.
      if (!rootRef.current?.matches(":hover, :focus-within")) return;

      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        // Mid-collapse, count from where the queue is heading, not from nothing.
        const currentId = activeId ?? pendingIdRef.current;
        const idx = items.findIndex((item) => item.id === currentId);
        const nextIdx = e.key === "ArrowDown"
          ? Math.min(idx + 1, items.length - 1)
          : Math.max(idx - 1, 0);
        const target = items[nextIdx];
        if (target && target.id !== currentId) handleClick(target.id);
        return;
      }

      if (!activeId) return;
      if (e.key === "a" || e.key === "A") approve(activeId);
      if (e.key === "d" || e.key === "D") deny(activeId);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [items, activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleCollapseComplete() {
    if (pendingIdRef.current !== null) {
      setActiveId(pendingIdRef.current);
      pendingIdRef.current = null;
    }
  }

  return (
    <div ref={rootRef} data-nudge="approval-queue" className="w-fit flex flex-col" style={{ gap: "8px" }}>
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((item) => (
          <motion.div
            key={item.id}
            layout="position"
            transition={{ type: "spring", duration: 0.5, bounce: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          >
            <QueueItemExpanded
              request={item}
              isActive={item.id === activeId}
              status={statuses[item.id] ?? "pending"}
              isLoading={isLoading}
              meter={meter}
              pendingValue={pendingValue[item.id]}
              onClick={() => handleClick(item.id)}
              onCollapseComplete={handleCollapseComplete}
              onApprove={() => approve(item.id)}
              onDeny={() => deny(item.id)}
              onModify={(val) => modify(item.id, val)}
              onPendingValueChange={(val) => setPendingValue(item.id, val)}
            />
          </motion.div>
        ))}
      </AnimatePresence>

      {items.length === 0 && <div data-nudge-state="empty" />}
    </div>
  );
}
