// Set this to the existing staff project collection URL with PATCH handlers.
const base = String(
  (import.meta as any).env?.VITE_PORTAL_PROJECTS_API_URL || "",
)
  .trim()
  .replace(/\/+$/, "");

export const portalProjectMutationsEnabled = Boolean(base);

async function patch(path: string, body: Record<string, string>) {
  if (!base) {
    throw new Error("Portal project mutation API is not configured.");
  }
  const token =
    localStorage.getItem("staffToken") || localStorage.getItem("token");
  if (!token) throw new Error("Staff authentication required.");
  const response = await fetch(`${base}${path}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (response.status === 401) {
    window.dispatchEvent(new Event("session-expired"));
  }
  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }
  return data;
}

export const updatePortalProjectStatus = (
  id: string,
  status: string,
  previousStatus: string,
) => patch(`/${encodeURIComponent(id)}/status`, { status, previousStatus });

export const updatePortalStageStatus = (
  projectId: string,
  stageId: string,
  status: string,
  previousStatus: string,
) =>
  patch(
    `/${encodeURIComponent(projectId)}/stages/${encodeURIComponent(stageId)}/status`,
    { status, previousStatus },
  );
