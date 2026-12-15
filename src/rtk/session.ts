// The login token lives in an httpOnly cookie set by the server.
// Only non-secret details are kept here.

// The company the signed-in user is working in
export const getCompanyId = () => localStorage.getItem("company");

export const getSessionExpiry = () =>
  Number(localStorage.getItem("sessionExpiresAt")) || 0;

export const hasSession = () => getSessionExpiry() > 0;

// Saves what the app needs after a login. The token is only read for its expiry.
export const startSession = (user: any, token: string) => {
  const payload = JSON.parse(
    atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
  );

  localStorage.setItem("sessionExpiresAt", String(payload.exp * 1000));
  localStorage.setItem("user", JSON.stringify(user));
  localStorage.setItem("company", user.companyId);
  saveGroup(user.groupId);
};

// The employee's HR group and its work location
export const saveGroup = (group: any) => {
  localStorage.setItem("location", JSON.stringify(group?.locationId || null));
  localStorage.setItem("group", JSON.stringify(group || null));
};

// Clears the saved session. The full page load also drops all cached data.
export const endSession = () => {
  localStorage.clear();
  window.location.replace("/login");
};
