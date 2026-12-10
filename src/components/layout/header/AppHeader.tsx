import MobileHeader from "./MobileHeader.tsx";
import DesktopHeader from "./DesktopHeader.tsx";

const AppHeader = () => (
  <>
    <div className="md:hidden">
      <MobileHeader />
    </div>

    <div className="hidden md:block">
      <DesktopHeader />
    </div>
  </>
);

export default AppHeader;
