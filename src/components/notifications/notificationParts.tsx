// Pieces shared by the notifications sheet and the notifications page.
import { useRef, useState, type ReactNode } from "react";
import { Bell, CalendarDays, CheckCircle2, Clock3, FileText, Folder, MessageSquare, Paperclip, Users } from "@/components/icons";

/** The icon says what the notification is about. */
export const NotificationIcon = ({ type, model, className }: { type?: string; model?: string; className?: string }) => {
  const kind = type || "";
  if (kind.startsWith("comment")) return <MessageSquare className={className} />;
  if (kind.includes("attachment")) return <Paperclip className={className} />;
  if (kind.includes("member")) return <Users className={className} />;
  if (kind.startsWith("folder") || kind.startsWith("list") || kind.startsWith("workspace")) return <Folder className={className} />;
  if (kind.startsWith("task") || kind.startsWith("subtask")) return <CheckCircle2 className={className} />;
  if (model === "LeaveRequest") return <CalendarDays className={className} />;
  if (model === "OvertimeRequest") return <Clock3 className={className} />;
  if (model === "AdvanceRequest") return <FileText className={className} />;
  return <Bell className={className} />;
};

/** A card that can be swiped away, to either side, to mark it as read. A tap opens it. */
export const SwipeCard = ({ onOpen, onDismiss, children }: { onOpen: () => void; onDismiss: () => void; children: ReactNode }) => {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [gone, setGone] = useState(false);
  const start = useRef<number | null>(null);
  const moved = useRef(false);

  if (gone) return null;

  const finish = () => {
    if (start.current === null) return;
    start.current = null;
    setDragging(false);
    if (Math.abs(dx) > 90) {
      setDx(dx > 0 ? 400 : -400);
      window.setTimeout(() => {
        setGone(true);
        onDismiss();
      }, 180);
    } else {
      setDx(0);
    }
  };

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        start.current = e.clientX;
        moved.current = false;
      }}
      onPointerMove={(e) => {
        if (start.current === null) return;
        const distance = e.clientX - start.current;
        if (!moved.current && Math.abs(distance) > 8) {
          moved.current = true;
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        if (moved.current) setDx(distance);
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
      onClick={() => {
        if (moved.current) return;
        onOpen();
      }}
      style={{ transform: `translateX(${dx}px)`, opacity: 1 - Math.min(Math.abs(dx), 300) / 400, touchAction: "pan-y", transition: dragging ? "none" : "transform 180ms ease, opacity 180ms ease" }}
      className="flex w-full items-start gap-3 rounded-[20px] bg-white p-3 text-start"
    >
      {children}
    </button>
  );
};
