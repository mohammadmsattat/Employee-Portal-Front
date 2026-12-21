// The employee's own files: each kind that applies to him, the current file, the older ones, and adding a new one.
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/modal";
import { Empty } from "@/components/home/HomeCard";
import { AlertTriangle, CheckCircle2, Eye, FileText, Paperclip, Plus } from "@/components/icons";
import { Field, inputClass, primaryButton, secondaryButton } from "@/components/requests/formKit";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAddMyFileMutation, useGetMyFilesQuery, type FileState, type MyFile, type MyFileKind } from "@/rtk/Files/myFilesApi";

const MAX_MB = 10;

const STATE_CLASS: Record<FileState, string> = {
  valid: "bg-green-100 text-status-approved",
  expiring: "bg-amber-100 text-amber-700",
  expired: "bg-red-100 text-red-600",
  missing: "bg-red-100 text-red-600",
  none: "bg-slate-100 text-slate-600",
};

const StateTag = ({ state }: { state: FileState }) => {
  const { t } = useTranslation();
  return <span className={cn("shrink-0 rounded-full px-3 py-1 text-caption font-semibold", STATE_CLASS[state])}>{t(`files.state.${state}`)}</span>;
};

const sizeText = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

const extOf = (name: string) => (name.includes(".") ? name.split(".").pop()!.slice(0, 4).toUpperCase() : "FILE");

const daysUntil = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);

const FileLine = ({ file, label }: { file: MyFile; label?: string }) => {
  const { t } = useTranslation();
  const left = file.expiryDate ? daysUntil(file.expiryDate) : null;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-[11px] font-bold tracking-wide text-primary">{extOf(file.originalName)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-label font-medium text-foreground">
          <bdi>{file.originalName}</bdi>
        </span>
        <span className="block truncate text-caption text-muted-foreground">
          {label ? `${label} · ` : ""}
          {t("files.added", { date: formatDate(file.uploadedAt) })} · <bdi>{sizeText(file.size)}</bdi>
        </span>
        {file.expiryDate && left !== null && (
          <span className={cn("mt-0.5 block truncate text-caption font-medium", left < 0 ? "text-destructive" : left <= 30 ? "text-amber-600" : "text-muted-foreground")}>
            {t("files.expires", { date: formatDate(file.expiryDate) })} · {left < 0 ? t("files.expiredAgo", { count: -left }) : t("files.daysLeft", { count: left })}
          </span>
        )}
      </span>
      <a href={file.url} target="_blank" rel="noopener noreferrer" title={t("files.open")} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground transition hover:bg-slate-200">
        <Eye className="h-4 w-4" />
      </a>
    </div>
  );
};

const AddFileModal = ({ kind, onClose }: { kind: MyFileKind; onClose: () => void }) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [addFile, { isLoading }] = useAddMyFileMutation();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [expiry, setExpiry] = useState("");
  const [error, setError] = useState("");

  const pick = (chosen: File | null) => {
    setError("");
    if (chosen && chosen.size > MAX_MB * 1024 * 1024) {
      setFile(null);
      return setError(t("files.tooBig", { mb: MAX_MB }));
    }
    setFile(chosen);
  };

  const submit = async () => {
    if (!file) return setError(t("files.choose"));
    setError("");
    const body = new FormData();
    body.append("fileTypeId", kind.fileTypeId);
    if (kind.hasExpiry && expiry) body.append("expiryDate", expiry);
    body.append("file", file);
    try {
      await addFile(body).unwrap();
      toast({ title: t("files.done") });
      onClose();
    } catch (err) {
      const code = (err as { data?: { code?: string } })?.data?.code;
      setError(code === "FILE_TOO_BIG" ? t("files.tooBig", { mb: MAX_MB }) : code === "FILE_TYPE_INVALID" ? t("files.badType") : t("files.failed"));
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={kind.name}
      eyebrow={kind.file ? t("files.addNew") : t("files.addFirst")}
      footer={
        <>
          <button type="button" className={secondaryButton} onClick={onClose}>
            {t("buttons.cancel")}
          </button>
          <button type="button" className={primaryButton} onClick={submit} disabled={isLoading || !file}>
            {isLoading ? t("files.uploading") : t("files.upload")}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {kind.file && <p className="rounded-2xl bg-secondary px-4 py-3 text-caption text-muted-foreground">{t("files.keepOld")}</p>}
        <Field label={t("files.file")}>
          <input ref={input} type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.txt" className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
          <button type="button" onClick={() => input.current?.click()} className="flex h-12 w-full items-center gap-2 rounded-2xl bg-white px-4 text-start text-body text-foreground">
            <Paperclip className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">
              <bdi>{file ? file.name : t("files.choosePlaceholder")}</bdi>
            </span>
          </button>
          <p className="mt-1 px-1 text-caption text-muted-foreground">{t("files.limit", { mb: MAX_MB })}</p>
        </Field>
        {kind.hasExpiry && (
          <Field label={t("files.expiryDate")} optional>
            <input type="date" className={inputClass} value={expiry} onChange={(e) => setExpiry(e.target.value)} />
            <p className="mt-1 px-1 text-caption text-muted-foreground">{t("files.expiryHint")}</p>
          </Field>
        )}
        {error && <p className="px-1 text-caption font-medium text-destructive">{error}</p>}
      </div>
    </Modal>
  );
};

const CHIP_CLASS: Record<FileState, string> = {
  valid: "bg-green-100 text-status-approved",
  expiring: "bg-amber-100 text-amber-700",
  expired: "bg-red-100 text-red-600",
  missing: "bg-red-100 text-red-600",
  none: "bg-slate-100 text-slate-500",
};

const KindCard = ({ kind, onAdd }: { kind: MyFileKind; onAdd: () => void }) => {
  const { t } = useTranslation();
  const [showOld, setShowOld] = useState(false);
  const urgent = kind.state === "missing" || kind.state === "expired";
  return (
    <section className="surface flex flex-col p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl", CHIP_CLASS[kind.state])}>
            <FileText className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-section font-semibold text-foreground">
              <bdi>{kind.name}</bdi>
            </h2>
            <p className="text-caption text-muted-foreground">{kind.required ? t("files.required") : t("files.optional")}</p>
          </div>
        </div>
        <StateTag state={kind.state} />
      </div>

      <div className="mt-4 flex-1 space-y-1.5">
        {kind.file ? (
          <FileLine file={kind.file} />
        ) : (
          <div className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-slate-300 bg-white/60 px-4 py-5 text-center">
            <Paperclip className="h-5 w-5 text-muted-foreground" />
            <p className="text-caption text-muted-foreground">{t("files.nothingYet")}</p>
          </div>
        )}
        {showOld && kind.history.map((f) => <FileLine key={f._id} file={f} label={t("files.older")} />)}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onAdd}
          className={cn(
            "flex h-10 items-center gap-2 rounded-full px-4 text-label font-semibold transition",
            urgent || !kind.file ? "bg-primary text-white hover:bg-portal-hover" : "border border-slate-300/70 bg-white text-foreground hover:bg-secondary",
          )}
        >
          <Plus className="h-4 w-4" />
          {kind.file ? t("files.addNew") : t("files.addFirst")}
        </button>
        {kind.history.length > 0 && (
          <button type="button" onClick={() => setShowOld((v) => !v)} className="h-10 rounded-full px-3 text-label font-semibold text-muted-foreground transition hover:bg-secondary">
            {showOld ? t("files.hideOlder") : t("files.showOlder", { count: kind.history.length })}
          </button>
        )}
      </div>
    </section>
  );
};

const Stat = ({ icon: Icon, tone, count, label }: { icon: React.ComponentType<{ className?: string }>; tone: string; count: number; label: string }) => (
  <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-white/80 px-4 py-3">
    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", tone)}>
      <Icon className="h-4 w-4" />
    </span>
    <span className="min-w-0">
      <span className="block text-[20px] font-medium leading-tight text-foreground">
        <bdi>{count}</bdi>
      </span>
      <span className="block truncate text-caption text-muted-foreground">{label}</span>
    </span>
  </div>
);

export default function MyFiles({ embedded = false }: { embedded?: boolean }) {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useGetMyFilesQuery(undefined, { refetchOnMountOrArgChange: true });
  const [adding, setAdding] = useState<MyFileKind | null>(null);
  const kinds = data?.data ?? [];
  const valid = kinds.filter((k) => k.state === "valid").length;
  const attention = kinds.filter((k) => k.state === "expiring" || k.state === "expired").length;
  const missing = kinds.filter((k) => k.state === "missing" || k.state === "none").length;
  const percent = kinds.length ? Math.round((valid / kinds.length) * 100) : 0;

  return (
    <div className="space-y-4 py-1">
      {!embedded && <h1 className="page-title max-md:hidden">{t("files.title")}</h1>}

      {kinds.length > 0 && (
        <section className="surface p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="lg:w-1/2">
              <p className="text-caption text-muted-foreground">{t("files.title")}</p>
              <p className="mt-1 text-[30px] font-light leading-tight text-foreground">
                <bdi>{t("files.summary", { valid: `\u2066${valid}\u2069`, total: `\u2066${kinds.length}\u2069` })}</bdi>
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
                <div className="h-full rounded-full bg-status-approved transition-all duration-500" style={{ width: `${percent}%` }} />
              </div>
              <p className="mt-2 text-caption text-muted-foreground">{t("files.hint")}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 lg:w-[460px]">
              <Stat icon={CheckCircle2} tone="bg-green-100 text-status-approved" count={valid} label={t("files.state.valid")} />
              <Stat icon={AlertTriangle} tone="bg-amber-100 text-amber-700" count={attention} label={t("files.needAttention")} />
              <Stat icon={Paperclip} tone="bg-red-100 text-red-600" count={missing} label={t("files.state.missing")} />
            </div>
          </div>
        </section>
      )}

      {isLoading && <Empty text={t("files.loading")} />}
      {isError && <Empty text={t("files.loadFailed")} />}
      {data && !kinds.length && <Empty text={t("files.none")} />}

      <div className="grid gap-4 xl:grid-cols-2">
        {kinds.map((kind) => (
          <KindCard key={kind.fileTypeId} kind={kind} onAdd={() => setAdding(kind)} />
        ))}
      </div>

      {adding && <AddFileModal kind={adding} onClose={() => setAdding(null)} />}
    </div>
  );
}
