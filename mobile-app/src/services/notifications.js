import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function registerForPushNotificationsAsync() {
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Califnco Alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#0ea5e9',
      });
    }
    if (finalStatus !== 'granted') return null;
    const token = await Notifications.getExpoPushTokenAsync().catch(() => null);
    return token?.data || 'local-push-ready';
  } catch (err) {
    console.warn('Push registration skipped:', err?.message);
    return null;
  }
}

export async function triggerLocalNotification(title, body) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: null,
    });
  } catch (err) {
    console.warn('Local notification skipped:', err?.message);
  }
}

export async function sendOrderEmail({ toEmail, toName, orderId, amount }) {
  const serviceId = process.env.EXPO_PUBLIC_EMAILJS_SERVICE_ID;
  const templateId = process.env.EXPO_PUBLIC_EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.EXPO_PUBLIC_EMAILJS_PUBLIC_KEY;
  if (!serviceId || !templateId || !publicKey) return { sent: false };
  try {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: {
          to_email: toEmail,
          to_name: toName,
          subject: `Order Confirmed — ${orderId}`,
          message: `Thank you ${toName}! Your Califnco Aqua order ${orderId} for ₹${Number(amount).toLocaleString('en-IN')} is confirmed.`,
        },
      }),
    });
    return { sent: res.ok };
  } catch {
    return { sent: false };
  }
}

export async function sendOrderSms({ phone, orderId, amount }) {
  const apiKey = process.env.EXPO_PUBLIC_TEXTBEE_API_KEY;
  const deviceId = process.env.EXPO_PUBLIC_TEXTBEE_DEVICE_ID;
  if (!apiKey || !deviceId || !phone) return { sent: false };
  try {
    const cleanPhone = phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`;
    const res = await fetch(`https://api.textbee.dev/api/v1/gateway/devices/${deviceId}/send-sms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
      body: JSON.stringify({
        recipients: [cleanPhone],
        message: `Califnco Aqua: Order ${orderId} confirmed! Amount: Rs.${Number(amount).toLocaleString('en-IN')}. Track live in the app.`,
      }),
    });
    return { sent: res.ok };
  } catch {
    return { sent: false };
  }
}
