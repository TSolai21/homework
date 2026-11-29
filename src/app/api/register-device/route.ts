import { NextRequest, NextResponse } from 'next/server';
import { getAdminMessaging } from '@/lib/firebase/admin';

// In-memory token cache (persists across API calls in the same server runtime)
const registeredTokens = new Set<string>();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const token = body?.token?.trim();

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    registeredTokens.add(token);

    const messaging = getAdminMessaging();
    if (messaging) {
      try {
        // Subscribe this device token to FCM topics for instant broadcast delivery
        await messaging.subscribeToTopic([token], 'all_parents');
        await messaging.subscribeToTopic([token], 'circulars');
        await messaging.subscribeToTopic([token], 'homework');
        console.log('[API register-device] Subscribed token to topics (all_parents, circulars, homework)');
      } catch (fcmErr) {
        console.warn('[API register-device] Topic subscription notice:', fcmErr);
      }
    }

    return NextResponse.json({
      success: true,
      registeredTokensCount: registeredTokens.size,
    });
  } catch (err: any) {
    console.error('[API register-device] Error:', err);
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}

export function getRegisteredTokens(): string[] {
  return Array.from(registeredTokens);
}
