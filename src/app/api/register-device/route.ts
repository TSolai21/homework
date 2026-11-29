import { NextRequest, NextResponse } from 'next/server';
import { getAdminMessaging } from '@/lib/firebase/admin';

// In-memory token cache (persists across API calls in the same server runtime)
const registeredTokens = new Set<string>();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const token = body?.token?.trim();
    const role = body?.role || 'parent';
    const classSections: string[] = Array.isArray(body?.classSections) ? body.classSections : [];
    const teacherId = body?.teacherId?.trim() || '';

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    registeredTokens.add(token);

    const messaging = getAdminMessaging();
    if (messaging) {
      try {
        if (role === 'parent') {
          // Parents subscribe to topic_parents and their enrolled class topics
          await messaging.subscribeToTopic([token], 'topic_parents');
          for (const cls of classSections) {
            const cleanCls = cls.replace(/[^a-zA-Z0-9]/g, '_');
            await messaging.subscribeToTopic([token], 'class_' + cleanCls);
          }
          // Unsubscribe from staff/legacy topics to prevent duplicate deliveries
          try {
            await messaging.unsubscribeFromTopic([token], 'topic_teachers');
            await messaging.unsubscribeFromTopic([token], 'topic_admins');
            await messaging.unsubscribeFromTopic([token], 'all_parents'); // legacy topic — causes duplicate notifications
          } catch {}
          console.log('[API register-device] Subscribed parent token to topic_parents and classes');
        } else if (role === 'teacher') {
          // Teachers subscribe ONLY to teacher topics (NEVER to topic_parents)
          await messaging.subscribeToTopic([token], 'topic_teachers');
          if (teacherId) {
            const cleanTid = teacherId.replace(/[^a-zA-Z0-9]/g, '_');
            await messaging.subscribeToTopic([token], 'teacher_' + cleanTid);
          }
          try {
            await messaging.unsubscribeFromTopic([token], 'topic_parents');
            await messaging.unsubscribeFromTopic([token], 'all_parents');
          } catch {}
          console.log('[API register-device] Subscribed teacher token to topic_teachers');
        } else {
          // Admins
          await messaging.subscribeToTopic([token], 'topic_admins');
          try {
            await messaging.unsubscribeFromTopic([token], 'topic_parents');
            await messaging.unsubscribeFromTopic([token], 'all_parents');
          } catch {}
          console.log('[API register-device] Subscribed admin token to topic_admins');
        }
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
