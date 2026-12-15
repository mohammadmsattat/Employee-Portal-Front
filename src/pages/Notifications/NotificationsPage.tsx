import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { Bell, CheckCheck, Clock3, FileText, CalendarDays } from "@/components/icons";
import { usePageHeader } from "@/hooks/usePageHeader";
import { useIsPhone } from "@/components/home/HomeCard";
import { NotificationIcon, SwipeCard } from "@/components/notifications/notificationParts";
import { notificationText } from "@/utils/notificationText";
import { cn } from "@/lib/utils";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import {
  useGetMyNotificationsQuery,
  useMarkAllAsReadMutation,
  useMarkAsReadMutation,
} from "@/rtk/Notifications/NotificationsApi";

import { useNavigate } from "react-router-dom";
import {
  getNotificationRoute,
  type NotificationEntity,
} from "@/utils/notificationRoute";

type Notification = {
  _id: string;
  message: string;
  type?: string;
  isRead: boolean;
  createdAt: string;
  entity?: NotificationEntity;
};

const NotificationsPage = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  usePageHeader(t("notifications.title"));
  const phone = useIsPhone();

  const { data, isLoading } = useGetMyNotificationsQuery({
    page: 1,
    limit: 50,
  });

  const [markAllAsRead, { isLoading: isMarking }] = useMarkAllAsReadMutation();
  const [markAsRead] = useMarkAsReadMutation();

  const notifications: Notification[] = data?.data || [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead().unwrap();
    } catch (err) {
      console.error(err);
    }
  };

  // ✅ نسخة مبسّطة — تعتمد على الدالة المشتركة
  const handleNotificationClick = async (notification: Notification) => {
    try {
      if (!notification.isRead) {
        await markAsRead(notification._id).unwrap();
      }

      const target = getNotificationRoute(notification.entity);
      if (!target) return;

      navigate(target);
    } catch (err) {
      console.error(err);
    }
  };

  if (phone) {
    return (
      <PhoneNotifications
        notifications={notifications}
        loading={isLoading}
        marking={isMarking}
        onOpen={handleNotificationClick}
        onRead={(id) => void markAsRead(id)}
        onMarkAll={handleMarkAllAsRead}
      />
    );
  }

  const getNotificationIcon = (message = "") => {
    const lower = message.toLowerCase();

    if (lower.includes("leave")) {
      return <CalendarDays className="h-5 w-5 text-blue-600" />;
    }

    if (lower.includes("overtime")) {
      return <Clock3 className="h-5 w-5 text-violet-600" />;
    }

    return <FileText className="h-5 w-5 text-emerald-600" />;
  };

  return (
    <>
      <div className="space-y-6">
        {/* HERO */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_20px_45px_rgba(15,23,42,0.06)]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_35%)]" />

          <div className="relative flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between md:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                <Bell className="h-7 w-7" />
              </div>

              <div>
                <h1 className="text-3xl font-bold text-slate-900">
                  {t("notifications.title")}
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  {t("notifications.subtitle")}
                </p>
              </div>
            </div>

            {notifications.length > 0 && (
              <Button
                onClick={handleMarkAllAsRead}
                disabled={isMarking}
                className="h-11 rounded-2xl px-5"
              >
                <CheckCheck className="me-2 h-4 w-4" />
                {t("notifications.markAll")}
              </Button>
            )}
          </div>
        </section>

        {/* STATS */}
        <section className="grid gap-4 sm:grid-cols-3">
          <StatsCard title={t("notifications.total")} value={notifications.length} />
          <StatsCard
            title={t("notifications.unread")}
            value={unreadCount}
            valueClass="text-blue-600"
          />
          <StatsCard
            title={t("notifications.read")}
            value={notifications.length - unreadCount}
            valueClass="text-green-600"
          />
        </section>

        {/* LIST */}
        <section className="stagger space-y-4">
          {isLoading && (
            <Card className="rounded-3xl p-10 text-center">
              {t("notifications.loadingPage")}
            </Card>
          )}

          {!isLoading && notifications.length === 0 && (
            <Card className="rounded-3xl border-dashed p-14 text-center">
              <Bell className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-4 text-slate-500">{t("notifications.emptyPage")}</p>
            </Card>
          )}

          {notifications.map((notification, index) => (
            <Fragment key={notification._id}>
            {(index === 0 || dayKey(notification.createdAt) !== dayKey(notifications[index - 1].createdAt)) && (
              <h2 className="px-1 pt-2 text-label font-semibold text-slate-500">
                {t(`notifications.${dayKey(notification.createdAt)}`)}
              </h2>
            )}
            <Card
              onClick={() => handleNotificationClick(notification)}
              className={`
                relative cursor-pointer rounded-3xl border p-5
                transition hover:-translate-y-0.5
                ${
                  !notification.isRead
                    ? "border-blue-200 bg-blue-50/40"
                    : "border-slate-200 bg-white"
                }
              `}
            >
              {!notification.isRead && (
                <div className="absolute end-5 top-5 h-2.5 w-2.5 rounded-full bg-blue-500" />
              )}

              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border bg-white">
                  {getNotificationIcon(notification.message)}
                </div>

                <div className="flex-1">
                  <p className="text-sm text-slate-700">
                    {notificationText(notification.message, t)}
                  </p>
                  <p className="mt-3 text-xs text-slate-400">
                    {new Date(notification.createdAt).toLocaleString(i18n.language)}
                  </p>
                </div>
              </div>
            </Card>
            </Fragment>
          ))}
        </section>
      </div>
    </>
  );
};

export default NotificationsPage;

/* ================= STATS CARD ================= */
type StatsCardProps = {
  title: string;
  value: number;
  valueClass?: string;
};

const StatsCard = ({ title, value, valueClass }: StatsCardProps) => (
  <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
    <p className="text-sm text-slate-500">{title}</p>
    <p className={`mt-3 text-3xl font-bold ${valueClass || ""}`}>{value}</p>
  </div>
);

/* ================= PHONE ================= */
const STEP = 10;
const dayKey = (value: string) => {
  const date = new Date(value);
  const today = new Date();
  const days = Math.round((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())) / 86400000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : "earlier";
};

const PhoneNotifications = ({
  notifications,
  loading,
  marking,
  onOpen,
  onRead,
  onMarkAll,
}: {
  notifications: Notification[];
  loading: boolean;
  marking: boolean;
  onOpen: (notification: Notification) => void;
  onRead: (id: string) => void;
  onMarkAll: () => void;
}) => {
  const { t, i18n } = useTranslation();
  const [filter, setFilter] = useState<"" | "unread" | "read">("");
  const [visible, setVisible] = useState(STEP);

  const unread = notifications.filter((n) => !n.isRead).length;
  const read = notifications.length - unread;
  const shown = notifications.filter((n) => (filter === "unread" ? !n.isRead : filter === "read" ? n.isRead : true));

  const pills = [
    { key: "unread" as const, count: unread, box: "bg-[hsl(223_52%_42%)] text-[#fff]" },
    { key: "read" as const, count: read, box: "bg-brand/30 text-foreground" },
  ];

  return (
    <div className="stagger space-y-3 py-1">
      <div className="flex items-end gap-1.5 pt-1">
        {pills.map(({ key, count, box }) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => {
              setFilter(filter === key ? "" : key);
              setVisible(STEP);
            }}
            className="min-w-0 text-start"
            style={{ flex: `${count} 1 4.75rem` }}
          >
            <span className="block truncate px-1 pb-1 text-caption text-muted-foreground">{t(`notifications.${key}`)}</span>
            <span className={cn("flex h-11 items-center rounded-full px-4 text-label font-semibold transition", box, filter === key && "ring-2 ring-foreground")}>
              <bdi>{count}</bdi>
            </span>
          </button>
        ))}
        {unread > 0 && (
          <button
            type="button"
            onClick={onMarkAll}
            disabled={marking}
            aria-label={t("notifications.markAll")}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#14161C] text-[#fff] disabled:opacity-60"
          >
            <CheckCheck className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>

      {loading ? (
        <p className="py-10 text-center text-label text-muted-foreground">{t("notifications.loadingPage")}</p>
      ) : shown.length === 0 ? (
        <div className="flex flex-col items-center rounded-[22px] bg-white px-6 py-12 text-center">
          <Bell className="h-8 w-8 text-muted-foreground" />
          <p className="mt-3 text-label text-muted-foreground">{t("notifications.emptyPage")}</p>
        </div>
      ) : (
        <>
          {unread > 0 && filter !== "read" && <p className="px-1 text-caption text-muted-foreground">{t("notifications.swipeHint")}</p>}
          <div className="stagger space-y-2">
            {shown.slice(0, visible).map((n, index, list) => {
              const group = dayKey(n.createdAt);
              const heading = index === 0 || dayKey(list[index - 1].createdAt) !== group;
              const body = (
                <>
                  <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", n.isRead ? "bg-secondary text-muted-foreground" : "bg-brand/30 text-foreground")}>
                    <NotificationIcon type={n.type} model={n.entity?.model} className="h-[18px] w-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-label", n.isRead ? "text-muted-foreground" : "font-medium text-foreground")}>{notificationText(n.message, t)}</span>
                    <span className="mt-1 block text-caption text-muted-foreground">
                      <bdi>{new Date(n.createdAt).toLocaleString(i18n.language, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</bdi>
                    </span>
                  </span>
                  {!n.isRead && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[hsl(223_52%_42%)]" />}
                </>
              );
              return (
                <div key={n._id}>
                  {heading && <h2 className="mb-2 mt-3 px-1 text-label font-medium text-muted-foreground first:mt-0">{t(`notifications.${group}`)}</h2>}
                  {n.isRead ? (
                    <button type="button" onClick={() => onOpen(n)} className="flex w-full items-start gap-3 rounded-[20px] bg-white/60 p-3 text-start">
                      {body}
                    </button>
                  ) : (
                    <SwipeCard onOpen={() => onOpen(n)} onDismiss={() => onRead(n._id)}>
                      {body}
                    </SwipeCard>
                  )}
                </div>
              );
            })}
          </div>
          {shown.length > visible && (
            <div className="flex justify-center pt-1">
              <button type="button" onClick={() => setVisible(visible + STEP)} className="h-11 rounded-full bg-white px-8 text-label font-semibold text-primary">
                {t("requests.showMore")}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
