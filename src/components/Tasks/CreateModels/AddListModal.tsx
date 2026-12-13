import { useTranslation } from "react-i18next";
// AddListModal.jsx - نسخة محسنة بتصميم متطابق مع المنصة

import { Users, Bell, Trash2, List, UserPlus, Eye, EyeOff, Plus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  useCreateList,
  VISIBILITY,
  type Visibility,
  type Role,
} from "@/hooks/Tasks/CreateModels/useCreateList";
import MemberSearchSelect from "@/components/ui/MemberSearchSelect";
import { Switch } from "@/components/ui/switch";
import { Modal } from "@/components/ui/modal";

export const AddListModal = ({
  isOpen,
  onClose,
  workspaceId,
  folderId,
  refetchTree,
}) => {
  const { t } = useTranslation();
  console.log(workspaceId);
  console.log(folderId);
  
  const {
    name,
    setName,
    visibility,
    setVisibility,
    members,
    selectedUser,
    setSelectedUser,
    role,
    setRole,
    staffData,
    addMember,
    updateMember,
    removeMember,
    submit,
    isLoading,
  } = useCreateList({
    workspaceId,
    folderId,
    onClose,
    refetchTree,
  });

  if (!isOpen) return null;

  const isPrivate = visibility === "private";

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={t("taskForms.newList")}
      icon={<List className="h-5 w-5" />}
      className="sm:max-w-xl"
      footer={
        <>
          <Button
            variant="outline"
            onClick={onClose}
            className="h-10 w-full rounded-2xl border-slate-200 font-medium text-slate-700 hover:bg-slate-50 sm:h-11 sm:w-auto sm:rounded-lg"
          >
            {t("taskForms.cancel")}
          </Button>

          <Button
            onClick={submit}
            disabled={isLoading || !name.trim()}
            className="h-10 w-full rounded-2xl bg-blue-600 px-4 font-medium text-white hover:bg-blue-700 disabled:opacity-60 sm:h-11 sm:w-auto sm:rounded-lg sm:px-6"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                {t("taskForms.creating")}
              </span>
            ) : (
              t("taskForms.createList")
            )}
          </Button>
        </>
      }
    >
      <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 ring-1 ring-blue-200/30 backdrop-blur-sm">
        {isPrivate ? (
          <EyeOff className="h-3.5 w-3.5" />
        ) : (
          <Eye className="h-3.5 w-3.5" />
        )}
        <span>{t(isPrivate ? "taskForms.privateTitle" : "taskForms.publicTitle")}</span>
      </div>

      <div className="grid gap-3.5 sm:gap-4">
        {/* List Name */}
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 sm:mb-1.5 sm:text-sm">
            {t("taskForms.listNameLabel")} <span className="text-red-500">*</span>
          </label>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("taskForms.listName")}
            className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-100 sm:h-11 sm:rounded-lg sm:px-4"
          />
        </div>

        {/* Visibility */}
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 sm:mb-1.5 sm:text-sm">
            {t("taskForms.visibility")} <span className="text-red-500">*</span>
          </label>

          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            {VISIBILITY.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVisibility(v as Visibility)}
                className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-sm font-medium transition sm:rounded-lg sm:px-4 ${
                  visibility === v
                    ? "border-blue-500 bg-blue-50 text-blue-700 ring-2 ring-blue-200/50"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                {v === "public" ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
                <span>{t(`taskForms.${v}`)}</span>
              </button>
            ))}
          </div>

          <p className="mt-1.5 text-xs text-slate-500">
            {isPrivate
              ? t("taskForms.privateList")
              : t("taskForms.publicList")}
          </p>
        </div>

        {/* Members Section (only for private) */}
        {isPrivate && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 sm:mb-1.5 sm:text-sm">
                <Users className="mr-1 inline h-3.5 w-3.5 text-blue-500 sm:h-4 sm:w-4" />
                {t("taskForms.members")}
              </label>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex-1">
                  <MemberSearchSelect
                    options={staffData || []}
                    selectedValue={selectedUser}
                    onChange={setSelectedUser}
                    placeholder={t("taskForms.searchEmployee")}
                  />
                </div>

                <div className="flex gap-1.5 sm:gap-2">
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    className="h-10 flex-1 rounded-2xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 transition focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-100 sm:h-11 sm:flex-none sm:rounded-lg sm:px-3 sm:text-sm"
                  >
                    <option value="viewer">{t("taskForms.viewer")}</option>
                    <option value="member">{t("taskForms.member")}</option>
                    <option value="manager">{t("taskForms.manager")}</option>
                  </select>

                  <Button
                    onClick={addMember}
                    className="h-10 w-10 shrink-0 rounded-2xl bg-blue-600 text-white hover:bg-blue-700 sm:h-11 sm:w-11 sm:rounded-lg"
                  >
                    <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Members List */}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 sm:mb-1.5 sm:text-sm">
                {t("taskForms.addedMembers")} ({members?.length || 0})
              </label>

              <div className="max-h-[36vh] space-y-2 overflow-y-auto overscroll-contain sm:max-h-[38vh] md:max-h-[40vh]">
                {members?.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 text-center sm:p-8 sm:rounded-lg">
                    <UserPlus className="mx-auto h-7 w-7 text-slate-300 sm:h-8 sm:w-8" />
                    <p className="mt-1.5 text-sm font-medium text-slate-500 sm:mt-2">
                      {t("taskForms.noMembersAdded")}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400 sm:mt-1">
                      {t("taskForms.searchAbove")}
                    </p>
                  </div>
                ) : (
                  members.map((m) => {
                    const user = staffData?.find((u) => u._id === m.user);

                    const id = m?.user;
                    const displayName =
                      user?.fullName || user?.email || t("taskForms.unknownUser");
                    const initial = displayName.charAt(0).toUpperCase();
                    const isNotif = m?.notificationEnabled ?? true;

                    return (
                      <div
                        key={id}
                        className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-blue-200 active:bg-slate-50/50 sm:gap-3 sm:p-4 sm:rounded-lg sm:flex-row sm:items-center sm:justify-between"
                      >
                        {/* LEFT */}
                        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-sm font-bold text-blue-700 sm:h-10 sm:w-10 sm:rounded-lg">
                            {initial}
                          </div>

                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-slate-800">
                              {displayName}
                            </div>
                            <div className="truncate text-caption text-slate-500 sm:text-xs">
                              {user?.email || t("taskForms.noEmail")}
                            </div>
                          </div>
                        </div>

                        {/* RIGHT */}
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          {/* Notification */}
                          <div className="flex items-center gap-1.5 rounded-xl bg-slate-50 px-2 py-1 sm:px-3 sm:py-1.5">
                            <Bell className="h-3 w-3 text-slate-500 sm:h-3.5 sm:w-3.5" />
                            <Switch
                              checked={isNotif}
                              onCheckedChange={() =>
                                updateMember(id, {
                                  notificationEnabled: !isNotif,
                                })
                              }
                              className="data-[state=checked]:bg-blue-600 [&>span]:h-3 [&>span]:w-3 sm:[&>span]:h-3.5 sm:[&>span]:w-3.5"
                            />
                          </div>

                          {/* Role */}
                          <select
                            value={m.role}
                            onChange={(e) =>
                              updateMember(id, {
                                role: e.target.value as Role,
                              })
                            }
                            className="h-8 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-caption font-medium text-slate-700 transition hover:bg-white focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-100 sm:h-9 sm:rounded-lg sm:px-2.5 sm:text-xs"
                          >
                            <option value="viewer">{t("taskForms.viewer")}</option>
                            <option value="member">{t("taskForms.member")}</option>
                            <option value="manager">{t("taskForms.manager")}</option>
                          </select>

                          {/* Delete */}
                          <button
                            onClick={() => removeMember(id)}
                            className="flex h-8 w-8 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-500 transition hover:bg-red-100 hover:text-red-600 sm:h-9 sm:w-9 sm:rounded-lg"
                          >
                            <Trash2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};

export default AddListModal;