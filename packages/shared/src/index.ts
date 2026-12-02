export const BRAND = {
  name: "JK RANKERS",
  colors: {
    purple: "#873BFA",
    lime: "#B5EB00",
    dark: "#15121C",
    secondaryDark: "#211C2B",
    white: "#FFFFFF",
  },
} as const;

export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  FACULTY: "FACULTY",
  STUDIO_OPERATOR: "STUDIO_OPERATOR",
  STUDENT: "STUDENT",
} as const;

export type RoleCode = (typeof ROLES)[keyof typeof ROLES];

export const PERMISSIONS = {
  USERS_READ: "users:read",
  USERS_WRITE: "users:write",
  ROLES_MANAGE: "roles:manage",
  CATEGORIES_MANAGE: "categories:manage",
  COURSES_MANAGE: "courses:manage",
  BATCHES_MANAGE: "batches:manage",
  FACULTY_MANAGE: "faculty:manage",
  STUDENTS_MANAGE: "students:manage",
  SCHEDULES_MANAGE: "schedules:manage",
  CLASSES_MANAGE: "classes:manage",
  SECURE_LIVE_MANAGE: "secure_live:manage",
  SECURE_VIDEOS_MANAGE: "secure_videos:manage",
  SLIDE_MAP_MANAGE: "slide_map:manage",
  DOUBTS_MODERATE: "doubts:moderate",
  POLLS_MANAGE: "polls:manage",
  PAYMENTS_MANAGE: "payments:manage",
  NOTIFICATIONS_SEND: "notifications:send",
  REPORTS_VIEW: "reports:view",
  SETTINGS_MANAGE: "settings:manage",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const WS_EVENTS = {
  JOIN_CLASS: "class:join",
  LEAVE_CLASS: "class:leave",
  SLIDE_CHANGED: "slide:changed",
  DOUBT_CREATED: "doubt:created",
  DOUBT_UPDATED: "doubt:updated",
  DOUBT_DISPLAY_MAXHUB: "doubt:display_maxhub",
  POLL_PUBLISHED: "poll:published",
  POLL_VOTED: "poll:voted",
  POLL_CLOSED: "poll:closed",
  CHAT_MESSAGE: "chat:message",
  CLASS_STATUS_CHANGED: "class:status_changed",
} as const;
