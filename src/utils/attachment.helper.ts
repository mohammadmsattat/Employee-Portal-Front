import i18n from "i18next";
import {
  FileText,
  FileSpreadsheet,
  FileType,
  Image as ImageIcon,
  Paperclip,
  Presentation,
  Archive,
  type LucideIcon,
} from "@/components/icons";

// =========================
// FILE SIZE
// =========================
export const formatFileSize = (bytes?: number): string => {
  if (!bytes || bytes <= 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));

  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
};

// =========================
// FILE ICON
// =========================
export const getFileIcon = (category?: string): LucideIcon => {
  switch (category) {
    case "image":
      return ImageIcon;
    case "pdf":
      return FileText;
    case "word":
      return FileType;
    case "excel":
      return FileSpreadsheet;
    case "powerpoint":
      return Presentation;
    case "archive":
      return Archive;
    case "text":
      return FileText;
    default:
      return Paperclip;
  }
};

// =========================
// PREVIEWABLE
// =========================
export const isPreviewable = (category?: string): boolean => {
  return category === "image" || category === "pdf";
};

// =========================
// VALIDATION
// =========================
export const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "application/zip",
  "application/x-zip-compressed",
  "application/x-rar-compressed",
  "application/vnd.rar",
  "application/x-7z-compressed",
];

export const validateFile = (
  file: File,
): { valid: boolean; error?: string } => {
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: i18n.t("taskForms.fileTooLarge") };
  }

  if (!ALLOWED_MIME_TYPES.includes((file as any).mimetype || file.type)) {
    return { valid: false, error: i18n.t("taskForms.fileType") };
  }

  return { valid: true };
};

export const getFileCategoryFromMime = (mime: string = ""): string => {
  const m = mime.toLowerCase();
  if (m.startsWith("image/")) return "image";
  if (m === "application/pdf") return "pdf";
  if (m.includes("word") || m.includes("wordprocessingml")) return "word";
  if (m.includes("excel") || m.includes("spreadsheetml") || m === "text/csv")
    return "excel";
  if (m.includes("powerpoint") || m.includes("presentationml"))
    return "powerpoint";
  if (m.startsWith("text/")) return "text";
  if (
    m.includes("zip") ||
    m.includes("rar") ||
    m.includes("7z") ||
    m.includes("compressed")
  )
    return "archive";
  return "other";
};
