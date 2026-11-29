// Native Capacitor Bridge for Mobile App Experience (iOS, Android, and Web PWA)
'use client';

import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { App } from '@capacitor/app';
import { PushNotifications, Token, ActionPerformed, PushNotificationSchema } from '@capacitor/push-notifications';
import { playNotificationChime } from '../firebase/messaging';

export interface NativePushPayload {
  title: string;
  body: string;
  id?: string;
  data?: Record<string, unknown>;
}

// 1. Platform Detection
export const isNative = (): boolean => {
  return typeof window !== 'undefined' && Capacitor.isNativePlatform();
};

export const getPlatform = (): 'ios' | 'android' | 'web' => {
  if (typeof window === 'undefined') return 'web';
  return Capacitor.getPlatform() as 'ios' | 'android' | 'web';
};

// 2. Native Haptic Feedback with web vibration fallback
export const nativeHaptics = {
  // Light tap for tabs, filters, and toggles
  selection: async () => {
    if (typeof window === 'undefined') return;
    try {
      if (Capacitor.isNativePlatform()) {
        await Haptics.selectionStart();
        await Haptics.selectionChanged();
      } else if ('vibrate' in navigator) {
        navigator.vibrate(20);
      }
    } catch {
      // Ignore haptic errors
    }
  },

  // Button clicks, modal triggers
  impact: async (style: 'light' | 'medium' | 'heavy' = 'light') => {
    if (typeof window === 'undefined') return;
    try {
      if (Capacitor.isNativePlatform()) {
        const styleMap = {
          light: ImpactStyle.Light,
          medium: ImpactStyle.Medium,
          heavy: ImpactStyle.Heavy,
        };
        await Haptics.impact({ style: styleMap[style] });
      } else if ('vibrate' in navigator) {
        const vibMap = { light: 30, medium: 50, heavy: [70, 30, 70] };
        navigator.vibrate(vibMap[style]);
      }
    } catch {
      // Ignore haptic errors
    }
  },

  // Success notifications (e.g. homework published, doubt replied)
  notificationSuccess: async () => {
    if (typeof window === 'undefined') return;
    try {
      if (Capacitor.isNativePlatform()) {
        await Haptics.notification({ type: NotificationType.Success });
      } else if ('vibrate' in navigator) {
        navigator.vibrate([40, 60, 40]);
      }
    } catch {
      // Ignore
    }
  },

  // Error notifications (e.g. validation failure)
  notificationError: async () => {
    if (typeof window === 'undefined') return;
    try {
      if (Capacitor.isNativePlatform()) {
        await Haptics.notification({ type: NotificationType.Error });
      } else if ('vibrate' in navigator) {
        navigator.vibrate([100, 50, 100]);
      }
    } catch {
      // Ignore
    }
  },
};

// 3. Native App Environment Setup (Status bar, hardware back button)
export const setupNativeMobileApp = (options?: {
  onHardwareBack?: () => boolean; // Return true if handled (e.g. closed modal), false to let app navigate
}) => {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) {
    return () => {};
  }

  // Configure Native Status Bar
  try {
    StatusBar.setStyle({ style: Style.Light }).catch(() => {});
    if (Capacitor.getPlatform() === 'android') {
      StatusBar.setBackgroundColor({ color: '#2563EB' }).catch(() => {});
    }
  } catch (err) {
    console.warn('Status bar setup:', err);
  }

  // Handle Android Hardware Back Button
  let backListenerRemove: (() => void) | null = null;
  try {
    App.addListener('backButton', ({ canGoBack }) => {
      if (options?.onHardwareBack) {
        const handled = options.onHardwareBack();
        if (handled) return;
      }
      if (canGoBack) {
        window.history.back();
      } else {
        App.minimizeApp().catch(() => {});
      }
    }).then((handle) => {
      backListenerRemove = () => handle.remove();
    });
  } catch (err) {
    console.warn('Back button listener setup:', err);
  }

  return () => {
    if (backListenerRemove) backListenerRemove();
  };
};

// 4. Native Push Notifications Manager
export const registerNativePush = async (callbacks?: {
  onToken?: (token: string) => void;
  onNotification?: (notification: NativePushPayload) => void;
  onAction?: (action: ActionPerformed) => void;
}): Promise<{ granted: boolean; token: string | null }> => {
  if (typeof window === 'undefined') {
    return { granted: false, token: null };
  }

  // If running inside Capacitor Native App (iOS / Android)
  if (Capacitor.isNativePlatform()) {
    try {
      let permStatus = await PushNotifications.checkPermissions();

      if (permStatus.receive === 'prompt') {
        permStatus = await PushNotifications.requestPermissions();
      }

      if (permStatus.receive !== 'granted') {
        return { granted: false, token: null };
      }

      try {
        await PushNotifications.register();
      } catch (regErr) {
        console.warn('Native PushNotifications.register failed:', regErr);
      }

      return new Promise((resolve) => {
        // Registration token
        PushNotifications.addListener('registration', (token: Token) => {
          localStorage.setItem('capacitor_push_token', token.value);
          if (callbacks?.onToken) callbacks.onToken(token.value);
          resolve({ granted: true, token: token.value });
        });

        // Registration error
        PushNotifications.addListener('registrationError', (error) => {
          console.warn('Native push registration error:', error);
          resolve({ granted: false, token: null });
        });

        // Foreground notification received in native app
        PushNotifications.addListener('pushNotificationReceived', (notification: PushNotificationSchema) => {
          nativeHaptics.notificationSuccess();
          playNotificationChime();
          if (callbacks?.onNotification) {
            callbacks.onNotification({
              title: notification.title || 'Homework Notification',
              body: notification.body || '',
              id: notification.id,
              data: notification.data,
            });
          }
        });

        // User clicked on notification
        PushNotifications.addListener('pushNotificationActionPerformed', (action: ActionPerformed) => {
          if (callbacks?.onAction) {
            callbacks.onAction(action);
          }
        });

        // Resolve after 2s if no immediate token event (e.g. simulator)
        setTimeout(() => {
          const cached = localStorage.getItem('capacitor_push_token');
          resolve({ granted: true, token: cached });
        }, 2000);
      });
    } catch (err) {
      console.warn('Native push initialization failed, falling back:', err);
      return { granted: false, token: null };
    }
  }

  // Web fallback (uses browser Notification & FCM)
  return { granted: false, token: null };
};
