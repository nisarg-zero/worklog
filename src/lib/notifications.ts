export type NotificationSupport =
  | "unsupported"
  | NotificationPermission;

const FOCUS_NOTIFICATION_TITLE = "Focus goal reached";
const FOCUS_NOTIFICATION_TAG = "worklog-focus-goal";

let pendingPermissionRequest: Promise<NotificationSupport> | null = null;

export function getNotificationApi(): typeof Notification | null {
  if (typeof window === "undefined") return null;
  if (typeof Notification === "undefined" || !Notification) return null;
  return Notification;
}

export function getNotificationPermission(): NotificationSupport {
  const api = getNotificationApi();
  if (!api) return "unsupported";
  try {
    return api.permission;
  } catch {
    return "unsupported";
  }
}

/**
 * Requests notification permission only if it is still undecided. Callers must
 * invoke this from a user action (choosing a focus goal or enabling a
 * reminder), never automatically on load.
 */
export function requestNotificationPermission(): Promise<NotificationSupport> {
  const api = getNotificationApi();
  if (!api) return Promise.resolve("unsupported");
  try {
    if (api.permission !== "default") return Promise.resolve(api.permission);
  } catch {
    return Promise.resolve("unsupported");
  }

  if (pendingPermissionRequest) return pendingPermissionRequest;

  let request: Promise<NotificationPermission> | NotificationPermission;
  try {
    request = api.requestPermission();
  } catch {
    return Promise.resolve(getNotificationPermission());
  }

  pendingPermissionRequest = Promise.resolve(request)
    .then((result) => {
      if (
        result === "granted" ||
        result === "denied" ||
        result === "default"
      ) {
        return result;
      }
      return getNotificationPermission();
    })
    .catch(() => getNotificationPermission())
    .finally(() => {
      pendingPermissionRequest = null;
    });

  return pendingPermissionRequest;
}

export function requestNotificationPermissionForGoal(): void {
  void requestNotificationPermission();
}

/**
 * Shows the focus-completion browser notification when permission is already
 * granted. Clicking it focuses Worklog. Returns false on any failure so the
 * in-app celebration still works.
 */
export function showFocusGoalNotification(message: string): boolean {
  const api = getNotificationApi();
  if (!api) return false;
  try {
    if (api.permission !== "granted") return false;
    const notification = new api(FOCUS_NOTIFICATION_TITLE, {
      body: message,
      icon: "/icon.svg",
      tag: FOCUS_NOTIFICATION_TAG,
    });
    notification.onclick = (event) => {
      event.preventDefault();
      window.focus();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}
