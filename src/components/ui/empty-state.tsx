import type { LucideIcon } from "@/components/icons";

type EmptyStateProps = {
  icon: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
};

export const EmptyState = ({ icon: Icon, title, description }: EmptyStateProps) => (
  <div className="px-5 py-12 text-center">
    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
      <Icon className="h-6 w-6" />
    </div>
    <h3 className="text-sm font-semibold text-foreground">{title}</h3>
    {description && <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>}
  </div>
);
