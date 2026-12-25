// Phone notifications: ask permission, get this phone's push address (Expo push token)
// and save it for the signed-in user, so the server can alert the owner about new chats.
import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { supabase } from '@/shared/lib/supabaseClient';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function registerPushToken(userId: string) {
  if (Platform.OS === 'web' || !Device.isDevice) return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Messages',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return; // Set after the Expo project is created (eas init).
  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;

  // Saved in the push_tokens table (see supabase/push_tokens.sql). Ignored until that table exists.
  await supabase
    ?.from('push_tokens')
    .upsert({ user_id: userId, token, platform: Platform.OS, updated_at: new Date().toISOString() }, { onConflict: 'token' })
    .then(() => {}, () => {});
}

export function usePushNotifications(userId: string | null) {
  useEffect(() => {
    if (!userId) return;
    registerPushToken(userId).catch(() => {});
    // Tapping a notification opens the Inbox.
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const path = (response.notification.request.content.data as any)?.path;
      router.navigate(typeof path === 'string' ? (path as any) : '/inbox');
    });
    return () => sub.remove();
  }, [userId]);
}
