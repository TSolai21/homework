// Firebase Admin SDK Initialization (Server-Side)
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getMessaging, Messaging } from 'firebase-admin/messaging';
import fs from 'fs';
import path from 'path';

let messagingInstance: Messaging | null = null;

function initAdmin(): Messaging | null {
  if (messagingInstance) return messagingInstance;
  if (getApps().length > 0) {
    messagingInstance = getMessaging(getApps()[0]);
    return messagingInstance;
  }

  try {
    let serviceAccount: any = null;

    // 1. Try Base64 encoded environment variable (Best for Vercel & Production)
    if (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64) {
      try {
        const decoded = Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, 'base64').toString('utf8');
        serviceAccount = JSON.parse(decoded);
      } catch (err) {
        console.warn('[Firebase Admin] Failed parsing FIREBASE_SERVICE_ACCOUNT_BASE64:', err);
      }
    }

    // 2. Try local service-account.json file in development
    if (!serviceAccount && process.env.NODE_ENV !== 'production') {
      const localPaths = [
        path.join(process.cwd(), 'service-account.json'),
        '/Users/solaikumar/Downloads/homework2376-firebase-adminsdk-fbsvc-2b46532b6b.json',
      ];
      for (const p of localPaths) {
        if (fs.existsSync(/*turbopackIgnore: true*/ p)) {
          try {
            serviceAccount = JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ p, 'utf8'));
            break;
          } catch {
            // ignore
          }
        }
      }
    }

    // 3. Try standard env credentials
    if (!serviceAccount && process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
      serviceAccount = {
        projectId: process.env.FIREBASE_PROJECT_ID || 'homework2376',
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      };
    }

    if (serviceAccount && serviceAccount.private_key) {
      const app = initializeApp({
        credential: cert(serviceAccount),
        projectId: serviceAccount.project_id || 'homework2376',
      });
      messagingInstance = getMessaging(app);
      console.log('[Firebase Admin] Connected successfully to project:', serviceAccount.project_id);
      return messagingInstance;
    } else {
      console.warn('[Firebase Admin] Service account credentials not found. Remote push disabled.');
      return null;
    }
  } catch (err) {
    console.error('[Firebase Admin Init Error]:', err);
    return null;
  }
}

export const adminMessaging = initAdmin();
export function getAdminMessaging(): Messaging | null {
  return initAdmin();
}
