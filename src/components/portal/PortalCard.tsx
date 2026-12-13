import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PortalCardProps {
  children: ReactNode;
  className?: string;
}

const PortalCard = ({ children, className }: PortalCardProps) => {
  return (
    <div
      className={cn(
        "rounded-[28px] bg-white/50 ring-1 ring-white/70 backdrop-blur-xl",
        className
      )}
    >
      {children}
    </div>
  );
};

export default PortalCard;
