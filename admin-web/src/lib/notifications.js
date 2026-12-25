/**
 * Free notification integrations:
 * 1. EmailJS (https://www.emailjs.com/) — 200 free emails/month
 * 2. TextBee (https://textbee.dev/) — Free Android-gateway SMS
 * Both gracefully no-op with clear console logs when keys are not yet configured.
 */

export async function sendEmailNotification({ toEmail, toName, subject, message }) {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) {
    console.info('[EmailJS skipped — env keys not set]', { toEmail, subject });
    return { sent: false, reason: 'not_configured' };
  }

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
          subject,
          message,
        },
      }),
    });
    return { sent: res.ok, status: res.status };
  } catch (err) {
    console.error('[EmailJS error]', err);
    return { sent: false, reason: err.message };
  }
}

export async function sendSmsNotification({ phone, message }) {
  const apiKey = import.meta.env.VITE_TEXTBEE_API_KEY;
  const deviceId = import.meta.env.VITE_TEXTBEE_DEVICE_ID;

  if (!apiKey || !deviceId || !phone) {
    console.info('[TextBee SMS skipped — env keys not set]', { phone, message });
    return { sent: false, reason: 'not_configured' };
  }

  try {
    const cleanPhone = phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`;
    const res = await fetch(`https://api.textbee.dev/api/v1/gateway/devices/${deviceId}/send-sms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        recipients: [cleanPhone],
        message,
      }),
    });
    return { sent: res.ok, status: res.status };
  } catch (err) {
    console.error('[TextBee error]', err);
    return { sent: false, reason: err.message };
  }
}
