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
        "surface",
        className
      )}
    >
      {children}
    </div>
  );
};

export default PortalCard;
