import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';

/**
 * Official Razorpay TEST MODE Checkout inside WebView.
 * Accepts server-created `razorpayOrderId` & public `keyId` so Razorpay returns
 * a genuine cryptographic `razorpay_signature` for server-side HMAC-SHA256 verification.
 */
export default function RazorpayModal({
  visible,
  keyId,
  razorpayOrderId,
  amountPaise,
  orderRef,
  description,
  prefill = {},
  onSuccess,
  onFailure,
  onDismiss,
}) {
  const safeKeyId = String(keyId || '').replace(/[^a-zA-Z0-9_]/g, '');
  const safeRzpOrderId = String(razorpayOrderId || '').replace(/[^a-zA-Z0-9_]/g, '');
  const safeName = String(prefill.name || 'Califnco Customer').replace(/["<>]/g, '');
  const safeEmail = String(prefill.email || '').replace(/["<>]/g, '');
  const safePhone = String(prefill.phone || '').replace(/[^\d+]/g, '');
  const safeDesc = String(description || 'Califnco Aqua Order').replace(/["<>]/g, '');
  const amountINR = Math.round(Number(amountPaise || 0) / 100);

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    body {
      margin: 0; font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      background: #0f172a; color: #f8fafc;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      height: 100vh; text-align: center; padding: 24px;
    }
    .spinner {
      width: 36px; height: 36px; border: 3px solid rgba(14,165,233,0.2);
      border-top-color: #0ea5e9; border-radius: 50%; animation: spin 0.8s linear infinite;
      margin-bottom: 16px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    button {
      margin-top: 20px; padding: 12px 24px; background: #0284c7; color: white;
      border: none; border-radius: 12px; font-weight: 700; font-size: 14px;
    }
  </style>
</head>
<body>
  <div class="spinner"></div>
  <h3 style="margin:0 0 6px">Opening Razorpay TEST Checkout</h3>
  <p style="margin:0;color:#94a3b8;font-size:13px">Order ${orderRef} · ₹${amountINR.toLocaleString('en-IN')}</p>
  <button onclick="openCheckout()">Tap if checkout didn't open</button>

  <script>
    function post(payload) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(payload));
      }
    }

    function openCheckout() {
      try {
        if (!"${safeKeyId}".startsWith("rzp_test_")) {
          post({ event: 'error', message: 'Checkout blocked: TEST MODE key (rzp_test_*) required.' });
          return;
        }
        if (typeof Razorpay === 'undefined') {
          post({ event: 'error', message: 'Razorpay SDK failed to load. Check internet connection.' });
          return;
        }
        if (!"${safeRzpOrderId}") {
          post({ event: 'error', message: 'Missing server Razorpay order ID.' });
          return;
        }
        var options = {
          key: "${safeKeyId}",
          amount: ${Number(amountPaise || 0)},
          currency: "INR",
          order_id: "${safeRzpOrderId}",
          name: "Califnco Aqua",
          description: "${safeDesc}",
          notes: { order_ref: "${orderRef}" },
          prefill: {
            name: "${safeName}",
            email: "${safeEmail}",
            contact: "${safePhone}"
          },
          theme: { color: "#0284c7" },
          handler: function (response) {
            post({
              event: 'success',
              razorpay_payment_id: response.razorpay_payment_id || '',
              razorpay_order_id: response.razorpay_order_id || '',
              razorpay_signature: response.razorpay_signature || ''
            });
          },
          modal: {
            ondismiss: function () {
              post({ event: 'dismiss' });
            }
          }
        };
        var rzp = new Razorpay(options);
        rzp.on('payment.failed', function (resp) {
          post({
            event: 'failed',
            message: (resp && resp.error && resp.error.description) || 'Payment failed'
          });
        });
        rzp.open();
      } catch (err) {
        post({ event: 'error', message: String(err) });
      }
    }

    window.addEventListener('load', function () {
      setTimeout(openCheckout, 450);
    });
  </script>
</body>
</html>
  `;

  const handleMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.event === 'success') onSuccess?.(data);
      else if (data.event === 'failed' || data.event === 'error') onFailure?.(data.message);
      else if (data.event === 'dismiss') onDismiss?.();
    } catch {
      // ignore malformed
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onDismiss}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Razorpay Checkout (TEST MODE)</Text>
            <Text style={styles.headerSub}>
              {safeKeyId ? `${safeKeyId.slice(0, 12)}•••` : 'Pending'} · ₹{amountINR.toLocaleString('en-IN')}
            </Text>
          </View>
          <TouchableOpacity onPress={onDismiss} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
        <WebView
          originWhitelist={['*']}
          source={{ html }}
          javaScriptEnabled
          domStorageEnabled
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color="#0ea5e9" />
            </View>
          )}
          onMessage={handleMessage}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  header: {
    paddingTop: 46,
    paddingBottom: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#020617',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  headerTitle: { color: '#fff', fontWeight: '800', fontSize: 15 },
  headerSub: { color: '#38bdf8', fontSize: 11, marginTop: 2, fontWeight: '600' },
  closeBtn: { padding: 6, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.1)' },
  loading: { position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f172a' },
});
