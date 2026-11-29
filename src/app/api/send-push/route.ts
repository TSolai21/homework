import { NextRequest, NextResponse } from 'next/server';
import { getAdminMessaging } from '@/lib/firebase/admin';
import { getRegisteredTokens } from '../register-device/route';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const title = body?.title || 'School Notification';
    const messageBody = body?.body || 'You have a new update from school.';
    const tag = body?.tag || 'school-alert';
    const url = body?.url || '/';
    const topic = body?.topic || 'topic_parents';
    const token = body?.token;
    const senderToken = body?.senderToken?.trim() || '';
    const senderId = body?.senderId?.trim() || '';

    const messaging = getAdminMessaging();
    if (!messaging) {
      console.warn('[API send-push] Firebase Admin messaging not initialized.');
      return NextResponse.json({
        success: false,
        warning: 'Firebase Admin not initialized on server. Check FIREBASE_SERVICE_ACCOUNT_BASE64.',
      });
    }

    const payload = {
      notification: {
        title,
        body: messageBody,
      },
      data: {
        tag,
        url,
        senderToken,
        senderId,
        time: new Date().toISOString(),
      },
      android: {
        priority: 'high' as const,
        notification: {
          icon: 'icon',
          color: '#2563EB',
          sound: 'default',
          channelId: 'homework_alerts',
          visibility: 'public' as const, // Ensures notification is shown on lock screen
          priority: 'max' as const, // Heads-up banner & lock screen waking
          defaultSound: true,
          defaultVibrateTimings: true,
        },
      },
      apns: {
        headers: {
          'apns-priority': '10',
          'apns-push-type': 'alert',
        },
        payload: {
          aps: {
            alert: {
              title,
              body: messageBody,
            },
            sound: 'default',
            badge: 1,
            'content-available': 1,
          },
        },
      },
      webpush: {
        headers: {
          Urgency: 'high',
        },
        notification: {
          icon: '/icon.svg',
          badge: '/icon.svg',
          tag,
          requireInteraction: true, // Keeps it on lock screen / notification shade until handled
          vibrate: [200, 100, 200],
        },
        fcmOptions: {
          link: url,
        },
      },
    };

    const results: any[] = [];

    // 1. Send to FCM Topic (delivers to all phones subscribed to topic)
    try {
      const topicResponse = await messaging.send({
        ...payload,
        topic,
      });
      results.push({ target: `topic:${topic}`, messageId: topicResponse });
      console.log(`[API send-push] Successfully sent to topic ${topic}:`, topicResponse);
    } catch (err: any) {
      console.warn(`[API send-push] Error sending to topic ${topic}:`, err.message);
    }

    // 2. Also send directly to specific token if passed or all registered tokens (excluding author)
    const rawTokens = token ? [token] : getRegisteredTokens();
    const tokensToSend = rawTokens.filter((t) => t && t !== senderToken);
    if (tokensToSend.length > 0) {
      try {
        const multicastResponse = await messaging.sendEachForMulticast({
          ...payload,
          tokens: tokensToSend,
        });
        results.push({
          target: 'registered_tokens',
          successCount: multicastResponse.successCount,
          failureCount: multicastResponse.failureCount,
        });
        console.log('[API send-push] Multicast sent:', multicastResponse.successCount, 'successes');
      } catch (err: any) {
        console.warn('[API send-push] Multicast error:', err.message);
      }
    }

    return NextResponse.json({
      success: true,
      delivered: results,
    });
  } catch (err: any) {
    console.error('[API send-push] Error:', err);
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}
