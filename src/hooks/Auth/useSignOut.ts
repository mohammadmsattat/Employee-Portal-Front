import { useHrSignOutMutation } from "@/rtk/Auth/AuthApi";
import { endSession } from "@/rtk/session";

export const useSignOut = () => {
  const [signOutRequest, { isLoading: isSigningOut }] = useHrSignOutMutation();

  const signOut = async () => {
    const user = JSON.parse(localStorage.getItem("user") || "null");

    try {
      await signOutRequest({ email: user?.email }).unwrap();
    } catch {
      // Sign out locally even if the server can't be reached
    } finally {
      endSession();
    }
  };

  return { signOut, isSigningOut };
};
