import { useTranslation } from "react-i18next";
// ListMembersModal.jsx - نسخة محسنة بتصميم متطابق مع المنصة

import { useMemo, useState } from "react";
import { Plus, Loader2, Users, CheckCircle2, Bell, Trash2, UserPlus, List } from "@/components/icons";
import { Button } from "@/components/ui/button";

import {
  useGetListByIdQuery,
  useAddListMemberMutation,
  useRemoveListMemberMutation,
  useUpdateListMutation,
} from "@/rtk/Tasks/listApi";

import { useGetAllStaffQuery } from "@/rtk/Staff/StaffApi";
import MemberSearchSelect from "@/components/ui/MemberSearchSelect";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Modal } from "@/components/ui/modal";

export const ListMembersModal = ({
  isOpen,
  onClose,
  list,
  workspace,
  folderId,
}) => {
  const { t } = useTranslation();
  const { toast } = useToast();

  const listId = list?._id;

  const { data, refetch } = useGetListByIdQuery(
    { id: listId, workspaceId: workspace?._id, folderId },
    { skip: !listId || !workspace?._id },
  );

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  }, []);

  const { data: staffData } = useGetAllStaffQuery({});

  const [updateList] = useUpdateListMutation();
  const [addMember, { isLoading: adding }] = useAddListMemberMutation();
  const [removeMember, { isLoading: removing }] = useRemoveListMemberMutation();

  const [selectedUser, setSelectedUser] = useState("");
  const [role, setRole] = useState("member");

  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);
  const [successMemberId, setSuccessMemberId] = useState<string | null>(null);

  if (!isOpen) return null;

  const members = data?.data?.members || [];

  const handleAdd = async () => {
    if (!selectedUser || !workspace?._id || !listId) return;

    try {
      const exists = members.some((m) => m.user?._id === selectedUser);

      if (exists) {
        toast({
          title: t("taskForms.info"),
          description: t("taskForms.existsList"),
        });
        return;
      }

      await addMember({
        workspaceId: workspace._id,
        folderId,
        id: listId,
        userId: selectedUser,
        role,
        notificationsEnabled: role === "manager",
      }).unwrap();

      setSelectedUser("");
      refetch();

      toast({
        title: t("taskForms.memberAdded"),
        description: t("taskForms.addedToList"),
      });
    } catch (err) {
      console.error(err);
      toast({
        title: t("taskForms.addFailed"),
        variant: "destructive",
      });
    }
  };

  const handleRemove = async (userId) => {
    try {
      await removeMember({
        workspaceId: workspace._id,
        folderId,
        id: listId,
        userId,
      }).unwrap();

      refetch();

      toast({
        title: t("taskForms.memberRemoved"),
      });
    } catch (err) {
      console.error(err);
      toast({
        title: t("taskForms.removeFailed"),
        variant: "destructive",
      });
    }
  };

  const handleRoleChange = async (memberUser, newRole) => {
    try {
      setUpdatingMemberId(memberUser?._id);
      setSuccessMemberId(null);

      const updatedMembers = members.map((member) => ({
        user: member.user?._id || member.user,
        role: member.user?._id === memberUser?._id ? newRole : member.role,
      }));

      await updateList({
        workspaceId: workspace._id,
        folderId,
        id: listId,
        data: { members: updatedMembers },
      }).unwrap();

      await refetch();

      setSuccessMemberId(memberUser?._id);
      setTimeout(() => setSuccessMemberId(null), 1200);

      toast({
        title: t("taskForms.roleUpdated"),
        description: `${memberUser?.fullName || t("taskForms.user")} → ${newRole}`,
      });
    } catch (err) {
      console.error(err);
      toast({
        title: t("taskForms.updateFailed"),
        variant: "destructive",
      });
    } finally {
      setUpdatingMemberId(null);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={data?.data?.name || t("taskForms.listMembers")}
      eyebrow={t("taskForms.manageMembers")}
      icon={<List className="h-5 w-5" />}
      footer={
        <Button
          onClick={onClose}
          variant="outline"
          className="h-10 w-full rounded-2xl border-slate-200 font-medium text-slate-700 hover:bg-slate-50 sm:h-11 sm:w-auto sm:rounded-lg"
        >
          {t("taskForms.close")}
        </Button>
      }
    >
      <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 ring-1 ring-blue-200/30 backdrop-blur-sm">
        <Users className="h-3.5 w-3.5" />
        <span>
          {t("taskForms.membersCount", { number: members.length })}
        </span>
      </div>

      <div className="grid gap-4">
        {/* Add Member Section */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            <UserPlus className="mr-1.5 inline h-4 w-4 text-blue-500" />
            {t("taskForms.addMember")}
          </label>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex-1">
              <MemberSearchSelect
                options={staffData?.data || []}
                selectedValue={selectedUser}
                onChange={setSelectedUser}
                placeholder={t("taskForms.searchEmployee")}
              />
            </div>

            <div className="flex gap-1.5 sm:gap-2">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="h-10 flex-1 rounded-2xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 transition focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-100 sm:h-11 sm:flex-none sm:rounded-lg sm:px-3 sm:text-sm"
              >
                <option value="viewer">{t("taskForms.viewer")}</option>
                <option value="member">{t("taskForms.member")}</option>
                <option value="manager">{t("taskForms.manager")}</option>
              </select>

              <Button
                onClick={handleAdd}
                disabled={adding || !selectedUser}
                className="h-10 w-10 shrink-0 rounded-2xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 sm:h-11 sm:w-11 sm:rounded-lg"
              >
                {adding ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin sm:h-4 sm:w-4" />
                ) : (
                  <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Members List */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            {t("taskForms.members")} ({members.length})
          </label>

          <div className="max-h-[42vh] space-y-2 overflow-y-auto overscroll-contain sm:max-h-[44vh] md:max-h-[46vh]">
            {members.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 text-center sm:p-8 sm:rounded-lg">
                <Users className="mx-auto h-7 w-7 text-slate-300 sm:h-8 sm:w-8" />
                <p className="mt-1.5 text-sm font-medium text-slate-500 sm:mt-2">
                  {t("taskForms.emptyList")}
                </p>
                <p className="mt-0.5 text-xs text-slate-400 sm:mt-1">
                  {t("taskForms.collabList")}
                </p>
              </div>
            ) : (
              members.map((m) => {
                const memberUser = m.user;

                const isOwner = m.role === "owner";

                const isUpdating = updatingMemberId === memberUser?._id;
                const isSuccess = successMemberId === memberUser?._id;

                return (
                  <div
                    key={memberUser?._id}
                    className={`relative flex flex-col gap-2 rounded-2xl border p-3 transition sm:gap-3 sm:p-4 sm:rounded-lg sm:flex-row sm:items-center sm:justify-between ${
                      isUpdating
                        ? "border-blue-300 bg-blue-50/40"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm"
                    }`}
                  >
                    {/* Loading overlay */}
                    {isUpdating && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/60 sm:rounded-lg">
                        <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                      </div>
                    )}

                    {/* LEFT */}
                    <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 text-sm font-bold text-blue-700 sm:h-10 sm:w-10 sm:rounded-lg">
                        {(memberUser?.fullName ||
                          memberUser?.email ||
                          "?")[0]?.toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-slate-800">
                          {memberUser?.fullName || t("taskForms.unknownUser")}
                        </div>
                        <div className="truncate text-caption text-slate-500 sm:text-xs">
                          {memberUser?.email}
                        </div>
                      </div>
                    </div>

                    {/* RIGHT */}
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      {/* Notification */}
                      <div className="flex items-center gap-1.5 rounded-xl bg-slate-50 px-2 py-1 sm:px-3 sm:py-1.5">
                        <Bell className="h-3 w-3 text-slate-500 sm:h-3.5 sm:w-3.5" />
                        <Switch
                          checked={Boolean(m.notificationsEnabled)}
                          disabled={isUpdating}
                          onCheckedChange={async (checked) => {
                            try {
                              setUpdatingMemberId(memberUser?._id);
                              setSuccessMemberId(null);

                              const updatedMembers = members.map(
                                (member) => ({
                                  user: member.user?._id || member.user,
                                  role: member.role,
                                  notificationsEnabled:
                                    (member.user?._id || member.user) ===
                                    memberUser?._id
                                      ? checked
                                      : Boolean(member.notificationsEnabled),
                                }),
                              );

                              await updateList({
                                workspaceId: workspace._id,
                                folderId,
                                id: listId,
                                data: {
                                  members: updatedMembers,
                                },
                              }).unwrap();

                              await refetch();

                              setSuccessMemberId(memberUser?._id);

                              setTimeout(() => {
                                setSuccessMemberId(null);
                              }, 1200);

                              toast({
                                title: checked
                                  ? t("taskForms.notifOn")
                                  : t("taskForms.notifOff"),
                                description:
                                  memberUser?.fullName || t("taskForms.memberUpdated"),
                              });
                            } catch (err) {
                              console.error(err);
                              toast({
                                title: t("taskForms.updateFailed"),
                                variant: "destructive",
                              });
                            } finally {
                              setUpdatingMemberId(null);
                            }
                          }}
                          className="data-[state=checked]:bg-blue-600 [&>span]:h-3 [&>span]:w-3 sm:[&>span]:h-3.5 sm:[&>span]:w-3.5"
                        />
                      </div>

                      {/* Role */}
                      {isOwner ? (
                        <span className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 sm:px-3.5 sm:py-1.5">
                          {t("taskForms.owner")}
                        </span>
                      ) : (
                        <div className="relative flex items-center">
                          <select
                            value={m.role}
                            disabled={isUpdating}
                            onChange={(e) =>
                              handleRoleChange(memberUser, e.target.value)
                            }
                            className="h-8 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 pr-7 text-caption font-medium text-slate-700 transition hover:bg-white focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:opacity-60 sm:h-9 sm:rounded-lg sm:px-2.5 sm:pr-8 sm:text-xs"
                          >
                            <option value="viewer">{t("taskForms.viewer")}</option>
                            <option value="member">{t("taskForms.member")}</option>
                            <option value="manager">{t("taskForms.manager")}</option>
                          </select>

                          {isSuccess && (
                            <CheckCircle2 className="absolute right-1.5 h-3.5 w-3.5 text-green-600 animate-pulse sm:right-2 sm:h-4 sm:w-4" />
                          )}
                        </div>
                      )}

                      {/* Delete */}
                      {!isOwner && (
                        <button
                          onClick={() => handleRemove(memberUser?._id)}
                          disabled={removing || isUpdating}
                          className="flex h-8 w-8 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-500 transition hover:bg-red-100 hover:text-red-600 disabled:opacity-50 sm:h-9 sm:w-9 sm:rounded-lg"
                        >
                          <Trash2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};