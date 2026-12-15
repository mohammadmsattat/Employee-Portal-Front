// A person's photo; without one, their initials (or an icon when there is no name either).
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserRound } from "@/components/icons";
import baseURL from "@/Api/GlobalData";
import { cn, getInitials } from "@/lib/utils";

export const PersonAvatar = ({ name, image, className }: { name?: string; image?: string; className?: string }) => {
  const source = image && !image.startsWith("http") ? `${baseURL}${image}` : image;

  return (
    <Avatar className={cn("h-11 w-11 ring-2 ring-white", className)}>
      {source && <AvatarImage src={source} alt="" className="object-cover" />}
      <AvatarFallback className="bg-accent text-label font-semibold text-foreground">
        {getInitials(name) || <UserRound className="h-1/2 w-1/2" />}
      </AvatarFallback>
    </Avatar>
  );
};
