// The employee's own files: each kind that applies to him, the current file, the older ones, and adding a new one.
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/modal";
import { Empty } from "@/components/home/HomeCard";
import { Eye, Paperclip, Plus } from "@/components/icons";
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

const FileLine = ({ file, label }: { file: MyFile; label?: string }) => {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2.5">
      <span className="min-w-0">
        <span className="block truncate text-label font-medium text-foreground">
          <bdi>{file.originalName}</bdi>
        </span>
        <span className="block truncate text-caption text-muted-foreground">
          {label ? `${label} · ` : ""}
          {t("files.added", { date: formatDate(file.uploadedAt) })} · <bdi>{sizeText(file.size)}</bdi>
          {file.expiryDate ? ` · ${t("files.expires", { date: formatDate(file.expiryDate) })}` : ""}
        </span>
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

const KindCard = ({ kind, onAdd }: { kind: MyFileKind; onAdd: () => void }) => {
  const { t } = useTranslation();
  const [showOld, setShowOld] = useState(false);
  return (
    <section className="surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-section font-semibold text-foreground">
            <bdi>{kind.name}</bdi>
          </h2>
          <p className="text-caption text-muted-foreground">{kind.required ? t("files.required") : t("files.optional")}</p>
        </div>
        <StateTag state={kind.state} />
      </div>

      <div className="mt-3 space-y-1.5">
        {kind.file ? <FileLine file={kind.file} /> : <p className="rounded-2xl bg-white px-4 py-3 text-caption text-muted-foreground">{t("files.nothingYet")}</p>}
        {showOld && kind.history.map((f) => <FileLine key={f._id} file={f} label={t("files.older")} />)}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={onAdd} className="flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-label font-semibold text-white transition hover:bg-portal-hover">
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

export default function MyFiles({ embedded = false }: { embedded?: boolean }) {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useGetMyFilesQuery(undefined, { refetchOnMountOrArgChange: true });
  const [adding, setAdding] = useState<MyFileKind | null>(null);
  const kinds = data?.data ?? [];

  return (
    <div className="space-y-4 py-1">
      {!embedded && <h1 className="page-title max-md:hidden">{t("files.title")}</h1>}
      <p className="px-1 text-caption text-muted-foreground">{t("files.hint")}</p>

      {isLoading && <Empty text={t("files.loading")} />}
      {isError && <Empty text={t("files.loadFailed")} />}
      {data && !kinds.length && <Empty text={t("files.none")} />}

      {kinds.map((kind) => (
        <KindCard key={kind.fileTypeId} kind={kind} onAdd={() => setAdding(kind)} />
      ))}

      {adding && <AddFileModal kind={adding} onClose={() => setAdding(null)} />}
    </div>
  );
}
