// The company the signed-in user is working in
export const getCompanyId = () => localStorage.getItem("company");

// Clears the saved session. The full page load also drops all cached data.
export const endSession = () => {
  localStorage.clear();
  window.location.replace("/login");
};
