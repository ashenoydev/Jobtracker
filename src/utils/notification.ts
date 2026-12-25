/**
 * Notification helper for SS Jobtracker
 * Supports both Web Notification API (desktop) and ServiceWorker showNotification (Android/iOS PWA)
 */

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  try {
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  } catch (err) {
    console.warn('Error requesting notification permission:', err);
    return false;
  }
}

export function isNotificationPermissionGranted(): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  return Notification.permission === 'granted';
}

export function canRequestNotificationPermission(): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  return Notification.permission === 'default';
}

export async function sendBrowserNotification(
  title: string,
  body?: string,
  icon = '/logo.png?v=11',
  tag?: string
) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;

  // Auto-request permission if still default
  if (Notification.permission === 'default') {
    try {
      const granted = await requestNotificationPermission();
      if (!granted) return;
    } catch {
      return;
    }
  }

  if (Notification.permission !== 'granted') return;

  const options: NotificationOptions & { vibrate?: number[] } = {
    icon,
    badge: '/icons/notification-badge.png?v=11',
    tag: tag || `${title}_${body || ''}`.slice(0, 32),
    vibrate: [200, 100, 200],
  };
  if (body && body !== title) {
    options.body = body;
  }

  // Hardware vibration on mobile devices
  if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([200, 100, 200]);
    } catch {
      // ignore
    }
  }

  // 1. Primary for Mobile (Android Chrome & mobile PWAs require ServiceWorker showNotification)
  if ('serviceWorker' in navigator) {
    try {
      let reg: ServiceWorkerRegistration | undefined = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        const regs = await navigator.serviceWorker.getRegistrations();
        if (regs && regs.length > 0) {
          reg = regs[0];
        }
      }
      if (!reg && 'ready' in navigator.serviceWorker) {
        reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 800)),
        ]);
      }

      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, options);
        return;
      }

      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: 'SHOW_NOTIFICATION',
          title,
          options,
        });
        return;
      }
    } catch (err) {
      console.warn('Service worker showNotification failed, trying fallback:', err);
    }
  }

  // 2. Desktop Fallback (new Notification constructor)
  try {
    new Notification(title, options);
  } catch (err) {
    console.warn('Notification constructor failed:', err);
  }
}
