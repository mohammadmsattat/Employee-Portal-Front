import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState, memo, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "@/components/icons";

// ==================== TYPES ====================
export type TaskPriority = "low" | "medium" | "high" | "urgent";

interface PriorityOption {
  value: TaskPriority;
  label: string;
  bg: string;
  text: string;
  dot: string;
  hover: string;
}

interface PriorityDropdownProps {
  priority?: string | null; // يقبل string لأن الـ Backend قد يرسل قيم غير متوقعة
  onChange?: (newPriority: TaskPriority) => void;
  disabled?: boolean;
  loading?: boolean;
  size?: "sm" | "md";
}

// ==================== CONFIG ====================
const PRIORITY_OPTIONS: PriorityOption[] = [
  {
    value: "low",
    label: "Low",
    bg: "bg-slate-50",
    text: "text-slate-700",
    dot: "bg-slate-400",
    hover: "hover:bg-slate-50",
  },
  {
    value: "medium",
    label: "Medium",
    bg: "bg-blue-50",
    text: "text-blue-700",
    dot: "bg-blue-500",
    hover: "hover:bg-blue-50",
  },
  {
    value: "high",
    label: "High",
    bg: "bg-amber-50",
    text: "text-amber-700",
    dot: "bg-amber-500",
    hover: "hover:bg-amber-50",
  },
  {
    value: "urgent",
    label: "Urgent",
    bg: "bg-red-50",
    text: "text-red-700",
    dot: "bg-red-500",
    hover: "hover:bg-red-50",
  },
];

const getConfig = (priority?: string | null): PriorityOption => {
  return (
    PRIORITY_OPTIONS.find((p) => p.value === priority) || PRIORITY_OPTIONS[1] // Default to medium
  );
};

// ==================== COMPONENT ====================
const PriorityDropdown = ({
  priority,
  onChange,
  disabled = false,
  loading = false,
  size = "sm",
}: PriorityDropdownProps) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [dropdownStyle, setDropdownStyle] = useState<CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentConfig = getConfig(priority);

  // ======================================
  // COMPUTE DROPDOWN POSITION
  // ======================================
  const updatePosition = () => {
    if (!triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();
    const dropdownHeight = 200;
    const spaceBelow = window.innerHeight - rect.bottom;
    const shouldOpenUp = spaceBelow < dropdownHeight + 20;

    setDropdownStyle({
      position: "fixed",
      top: shouldOpenUp ? rect.top - 8 : rect.bottom + 8,
      // kept inside the screen, also when the chip sits at the far end (Arabic)
      left: Math.max(8, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 180) - 8)),
      transform: shouldOpenUp ? "translateY(-100%)" : "translateY(0)",
      zIndex: 9999,
      minWidth: Math.max(rect.width, 160),
    });
  };

  // ======================================
  // TOGGLE
  // ======================================
  const handleToggle = () => {
    if (disabled || loading) return;

    if (!isOpen) {
      updatePosition();
    }

    setIsOpen((p) => !p);
  };

  // ======================================
  // UPDATE POSITION ON SCROLL/RESIZE
  // ======================================
  useEffect(() => {
    if (!isOpen) return;

    const handleUpdate = () => updatePosition();

    window.addEventListener("scroll", handleUpdate, true);
    window.addEventListener("resize", handleUpdate);

    return () => {
      window.removeEventListener("scroll", handleUpdate, true);
      window.removeEventListener("resize", handleUpdate);
    };
  }, [isOpen]);

  // ======================================
  // CLOSE ON OUTSIDE CLICK
  // ======================================
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // ======================================
  // CLOSE ON ESCAPE
  // ======================================
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  // ======================================
  // SELECT
  // ======================================
  const handleSelect = (newPriority: TaskPriority) => {
    setIsOpen(false);
    if (newPriority === priority) return;
    onChange?.(newPriority);
  };

  const sizeClasses =
    size === "md" ? "px-3 py-1.5 text-xs" : "px-2.5 py-1 text-caption";

  return (
    <>
      {/* TRIGGER */}
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        disabled={disabled || loading}
        className={`
          inline-flex items-center gap-1.5 rounded-full border
          ${currentConfig.bg} ${currentConfig.text}
          border-transparent
          ${sizeClasses}
          font-semibold whitespace-nowrap
          transition-all
          ${
            disabled || loading
              ? "cursor-not-allowed opacity-70"
              : "cursor-pointer hover:shadow-sm active:scale-95"
          }
        `}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${currentConfig.dot}`} />
        <span>{t(`tasks.priorities.${currentConfig.value}`)}</span>

        {!disabled && !loading && (
          <ChevronDown
            className={`h-3 w-3 transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        )}

        {loading && (
          <span className="h-3 w-3 rounded-full border-2 border-current border-t-transparent animate-spin" />
        )}
      </button>

      {/* DROPDOWN - Rendered via Portal */}
      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            style={dropdownStyle}
            className="bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="max-h-[200px] overflow-y-auto py-1">
              {PRIORITY_OPTIONS.map((option) => {
                const isCurrent = option.value === priority;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleSelect(option.value)}
                    className={`
                      w-full flex items-center gap-2.5
                      px-3 py-2 text-left text-sm
                      transition-colors whitespace-nowrap
                      ${option.hover}
                      ${isCurrent ? "bg-slate-50" : ""}
                    `}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${option.dot} shrink-0`}
                    />
                    <span
                      className={`flex-1 ${
                        isCurrent
                          ? "font-semibold text-slate-800"
                          : "font-medium text-slate-700"
                      }`}
                    >
                      {t(`tasks.priorities.${option.value}`)}
                    </span>
                    {isCurrent && (
                      <Check className="h-4 w-4 text-blue-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export default memo(PriorityDropdown);
