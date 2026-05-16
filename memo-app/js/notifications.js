// memo-app/js/notifications.js - placeholder, full implementation in Task 9

export async function initNotifications() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') {
    await Notification.requestPermission();
  }
}

export function scanAndReschedule() {
  // Will be fully implemented in Task 9
}
