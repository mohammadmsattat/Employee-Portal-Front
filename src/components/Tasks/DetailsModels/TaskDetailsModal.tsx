import { useState, useEffect, memo } from "react";
import { useTaskDetailsModal } from "@/hooks/Tasks/DetailsModels/useTaskDetailsModal";
import TaskEditor from "./TaskEditor";
import TaskActivity from "./TaskActivity";
import {
  DesktopHeader,
  MobileHeader,
  MobileTabs,
  getStatusConfig,
} from "./TaskDetailsHeader";

// ==================== TYPES ====================

interface User {
  _id: string;
  fullName?: string;
  email?: string;
  profileImage?: string;
}

interface AssignedTo {
  _id: string;
  fullName?: string;
  email?: string;
}

export interface TaskEntity {
  _id: string;
  title: string;
  description?: string;
  status: string;
  priority?: string;
  assignedTo?: AssignedTo[];
  dueDate?: string | Date;
  startDate?: string | Date;
  timeSpent?: string;
  tags?: string[];
  attachments?: any[];
  comments?: any[];
  subTasks?: any[];
  createdAt?: string | Date;
  updatedAt?: string | Date;
  createdBy?: User;
  [key: string]: any;
}

type EntityType = "task" | "subtask";
type ModalMode = "view" | "edit";

export interface Workspace {
  _id: string;
  name: string;
  [key: string]: any;
}

export interface List {
  _id: string;
  name: string;
  [key: string]: any;
}

interface Permissions {
  canCreateTask?: boolean;
  canUpdateTask?: boolean;
  canDeleteTask?: boolean;
  canManageMembers?: boolean;
  canUpdateDates?: boolean;
}

// ==================== PROPS TYPES ====================

interface TaskDetailsModalProps {
  entity: TaskEntity | null;
  entityType: EntityType;
  mode: ModalMode;

  isOpen: boolean;
  onClose: () => void;

  workspace: Workspace | null;
  folderName: string | null;
  listName: List | null;

  permissions?: Permissions | null;
  refetchTasks?: () => unknown;
}

// ==================== MAIN COMPONENT ====================

function TaskDetailsModal({
  entity,
  entityType,
  mode,
  isOpen,
  onClose,
  workspace,
  folderName,
  listName,
  permissions,
  refetchTasks,
}: TaskDetailsModalProps) {
  const [commentText, setCommentText] = useState<string>("");
  const [activeTab, setActiveTab] = useState<string>("details");
  const [isMobile, setIsMobile] = useState<boolean>(false);

  // ✅ State عشان نجبر الـ TaskEditor إنه يعيد الرسم لما نرفع ملف
  const [refreshKey, setRefreshKey] = useState(0);

  const canEdit = mode === "edit" && Boolean(permissions?.canUpdateTask);
  const canUpdateDates =
    mode === "edit" && Boolean(permissions?.canUpdateDates);

  const entityLabel = entityType === "subtask" ? "Subtask" : "Task";
  const modalTitle =
    mode === "edit" ? `Edit ${entityLabel}` : `${entityLabel} Details`;

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab("details");
    setCommentText("");
  }, [isOpen, entity?._id]);

  const {
    form,
    updateField,
    saveTask,
    isSaving,
    saveError,
    activity,
    addComment,
    openPanel,
    handleOpen,
    closeSubModal,
    popoverStyle,
    activityLoading,
    activityError,
    refetchActivity,
    attachmentsList,
    refetchAttachments,
  } = useTaskDetailsModal({
    entity,
    entityType,
    onClose,
    listId: listName?._id || "",
    canEdit,
  });

  const safeAttachments = attachmentsList || [];

  useEffect(() => {
    if (isOpen && entity?._id) {
      refetchActivity?.();
    }
  }, [isOpen, entity?._id, refetchActivity]);

  if (!isOpen || !entity) return null;

  const statusConfig = getStatusConfig(entity?.status);
  const activityCount = activity?.length || 0;

  return (
    <div className="fixed inset-0 z-[999] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4 md:p-6">
      <div
        className={`flex w-full flex-col overflow-hidden bg-white transition-all duration-300 ease-out ${isMobile ? "h-[100dvh] rounded-none animate-slideUp" : `rounded-t-[28px] sm:rounded-2xl shadow-[0_-20px_80px_rgba(15,23,42,0.28)] h-[96vh] sm:h-[92vh] sm:max-w-6xl`}`}
      >
        {isMobile ? (
          <MobileHeader
            entity={entity}
            onClose={onClose}
            statusConfig={statusConfig}
            listName={listName}
          />
        ) : (
          <DesktopHeader
            entity={entity}
            onClose={onClose}
            statusConfig={statusConfig}
            workspace={workspace}
            folderName={folderName}
            listName={listName}
            modalTitle={modalTitle}
          />
        )}

        {isMobile && (
          <MobileTabs
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            activityCount={activityCount}
          />
        )}

        <div className="flex-1 overflow-hidden flex flex-col sm:flex-row">
          <div
            className={`flex-1 flex flex-col overflow-hidden ${isMobile && activeTab !== "details" ? "hidden" : "flex"}`}
          >
            <TaskEditor
              key={`editor-${refreshKey}`} // ✅ بنغير الـ key عشان نجبر الـ Component يعيد الرسم
              form={form}
              updateField={updateField}
              saveTask={saveTask}
              canUpdateDates={canUpdateDates}
              entity={entity}
              entityType={entityType}
              openPanel={openPanel}
              handleOpen={handleOpen}
              popoverStyle={popoverStyle}
              closeSubModal={closeSubModal}
              workspaceId={workspace?._id || ""}
              refetchTasks={() => {
                // ✅ لما نرفع/نحذف ملف، بنحدث الـ Activity وبنغير الـ Key
                refetchActivity?.();
                setRefreshKey((prev) => prev + 1);
              }}
              listId={listName?._id || ""}
              canEdit={canEdit}
              isSaving={isSaving}
              saveError={saveError}
              isMobile={isMobile}
              attachments={safeAttachments}
              canDeleteAttachment={permissions?.canDeleteTask}
            />
          </div>

          <div
            className={`flex-1 flex flex-col min-w-0 overflow-hidden ${isMobile ? "border-t border-slate-200/50" : "border-l border-slate-200/50"} ${isMobile && activeTab !== "activity" ? "hidden" : "flex"}`}
          >
            <TaskActivity
              activity={activity}
              commentText={commentText}
              setCommentText={setCommentText}
              addComment={addComment}
              loading={activityLoading}
              error={activityError}
              refetch={refetchActivity}
              isMobile={isMobile}
              assignedTo={entity?.assignedTo || []}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(TaskDetailsModal);
