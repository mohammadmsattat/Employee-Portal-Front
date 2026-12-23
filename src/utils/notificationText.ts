// The server saves each notification as one English sentence. Known sentences are put in the user's language here;
// anything not recognised is shown as it was saved.
type T = (key: string, options?: any) => string;

// Names and titles keep their own direction inside an Arabic sentence
const iso = (value: string) => `⁨${value}⁩`;

const RULES: { re: RegExp; key: string; params: string[]; kind?: Record<string, "status" | "priority" | "request"> }[] = [
  { re: /^You were assigned to task "(.+)"$/, key: "assignedTask", params: ["title"] },
  { re: /^Task "(.+)" was created by (.+)$/, key: "taskCreated", params: ["title", "who"] },
  { re: /^You were assigned to subtask "(.+)"$/, key: "assignedSubtask", params: ["title"] },
  { re: /^Subtask "(.+)" was created$/, key: "subtaskCreated", params: ["title"] },
  { re: /^You were mentioned in a comment on task "(.+)"$/, key: "mention", params: ["title"] },
  { re: /^New comment added to task "(.+)"$/, key: "comment", params: ["title"] },
  { re: /^(.+) uploaded "(.+)" to task "(.+)"$/, key: "attachment", params: ["who", "file", "title"] },
  { re: /^Task "(.+)" was updated by (.+)$/, key: "taskUpdated", params: ["title", "who"] },
  { re: /^(.+) renamed task "(.+)" to "(.+)"$/, key: "taskRenamed", params: ["who", "from", "to"] },
  { re: /^(.+) changed task "(.+)" status to "(.+)"$/, key: "taskStatus", params: ["who", "title", "status"], kind: { status: "status" } },
  { re: /^(.+) changed priority of "(.+)" to "(.+)"$/, key: "taskPriority", params: ["who", "title", "priority"], kind: { priority: "priority" } },
  { re: /^(.+) updated due date for "(.+)"$/, key: "taskDueDate", params: ["who", "title"] },
  { re: /^(.+) updated assignees for "(.+)"$/, key: "taskAssignees", params: ["who", "title"] },
  { re: /^(.+) updated description of "(.+)"$/, key: "taskDescription", params: ["who", "title"] },
  { re: /^(.+) updated checklist of "(.+)"$/, key: "taskChecklist", params: ["who", "title"] },
  { re: /^You (?:have been|were) added to list "(.+)"$/, key: "listAdded", params: ["name"] },
  { re: /^List "(.+)" was created in folder$/, key: "listCreated", params: ["name"] },
  { re: /^List "(.+)" was updated$/, key: "listUpdated", params: ["name"] },
  { re: /^New member added to list "(.+)"$/, key: "listMember", params: ["name"] },
  { re: /^You were removed from list "(.+)"$/, key: "listRemoved", params: ["name"] },
  { re: /^You (?:have been|were) added to folder "(.+)"$/, key: "folderAdded", params: ["name"] },
  { re: /^Folder "(.+)" was created in workspace "(.+)"$/, key: "folderCreated", params: ["name", "workspace"] },
  { re: /^Folder "(.+)" was updated$/, key: "folderUpdated", params: ["name"] },
  { re: /^A new member was added to folder "(.+)"$/, key: "folderMember", params: ["name"] },
  { re: /^You were removed from folder "(.+)"$/, key: "folderRemoved", params: ["name"] },
  { re: /^You were added to workspace "(.+)"$/, key: "workspaceAdded", params: ["name"] },
  { re: /^Workspace "(.+)" was updated by (.+)$/, key: "workspaceUpdated", params: ["name", "who"] },
  { re: /^You were removed from workspace "(.+)"$/, key: "workspaceRemoved", params: ["name"] },
  { re: /^(.+) submitted a leave request awaiting your approval$/, key: "leaveNew", params: ["who"] },
  { re: /^(.+) submitted a (.+) overtime request awaiting your approval$/, key: "overtimeNew", params: ["who", "type"] },
  { re: /^(.+) submitted a (.+) advance request awaiting your approval$/, key: "advanceNew", params: ["who", "type"] },
  { re: /^Your leave request status changed to (.+)$/, key: "leaveStatus", params: ["status"], kind: { status: "request" } },
  { re: /^Your overtime request status changed to (.+)$/, key: "overtimeStatus", params: ["status"], kind: { status: "request" } },
  { re: /^Your advance request status changed to (.+)$/, key: "advanceStatus", params: ["status"], kind: { status: "request" } },
  { re: /^Stage "(.+)" of project "(.+)" has started\.$/, key: "stageStarted", params: ["stage", "name"] },
  { re: /^Project "(.+)" has started\.$/, key: "projectStarted", params: ["name"] },
  { re: /^Project "(.+)" was cancelled\.$/, key: "projectCancelled", params: ["name"] },
  { re: /^You are now the manager of project "(.+)"\.$/, key: "managerAssigned", params: ["name"] },
  { re: /^You are no longer the manager of project "(.+)"\.$/, key: "managerRemoved", params: ["name"] },
  { re: /^Your salary was paid: (.+)\.$/, key: "salaryPaid", params: ["amount"] },
  { re: /^A part of your salary was paid: (.+)\. The rest is still waiting\.$/, key: "salaryPartPaid", params: ["amount"] },
];

export const notificationText = (message: string | undefined, t: T): string => {
  const text = message || "";

  for (const rule of RULES) {
    const match = rule.re.exec(text);
    if (!match) continue;

    const values: Record<string, string> = {};
    rule.params.forEach((name, index) => {
      let value = match[index + 1];
      const kind = rule.kind?.[name];
      if (kind === "status") value = t(`tasks.statuses.${value}`, { defaultValue: value });
      else if (kind === "priority") value = t(`tasks.priorities.${value}`, { defaultValue: value });
      else if (kind === "request") value = t(`home.status.${value}`, { defaultValue: value });
      values[name] = iso(value);
    });

    return t(`notifications.msg.${rule.key}`, values);
  }

  return text;
};
