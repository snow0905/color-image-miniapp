// memo-app/js/notifications.js
import { getAll } from './store.js';
import { parseDateTime } from './utils.js';

export async function initNotifications() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') {
    await Notification.requestPermission();
  }
}

export function scheduleNotification(item) {
  if (!('serviceWorker' in navigator)) return;
  const dt = parseDateTime(item.dueDate, item.dueTime);
  const timestamp = dt.getTime();

  navigator.serviceWorker.ready.then((reg) => {
    if (!reg.active) return;
    reg.active.postMessage({
      type: 'schedule',
      id: item.id,
      title: item.title,
      dueTime: item.dueTime,
      timestamp,
    });
  });
}

export function cancelNotification(id) {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready.then((reg) => {
    if (!reg.active) return;
    reg.active.postMessage({ type: 'cancel', id });
  });
}

export function scanAndReschedule() {
  const now = new Date();
  const windowEnd = new Date(now.getTime() + 15 * 60 * 1000);

  const items = getAll().filter((item) => {
    if (item.completed) return false;
    const dt = parseDateTime(item.dueDate, item.dueTime);
    return dt >= now && dt <= windowEnd;
  });

  for (const item of items) {
    scheduleNotification(item);
  }
}
