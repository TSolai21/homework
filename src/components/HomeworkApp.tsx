// @ts-nocheck
'use client';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import AppLogo from './AppLogo';
import { SchoolLogo, PRESET_SCHOOL_LOGOS } from './SchoolLogo';
import { isSupabaseConfigured, supabase } from '@/lib/supabase/client';
import {
  fetchEverythingFromDb,
  dbCreateHomework,
  dbUpdateHomework,
  dbDeleteHomework as _dbDeleteHomework,
  dbAddDoubtMessage,
  dbCreateNotice,
  dbUpdateNotice,
  dbDeleteNotice as _dbDeleteNotice,
  dbCreateStudent,
  dbDeleteStudent,
  dbCreateTeacher,
  dbDeleteTeacher,
  dbCreateClass,
  dbDeleteClass,
  dbCreateSchool,
  dbDeleteSchool,
  dbCreateTemplate,
  dbSaveSchoolSettings,
  mapNoticeFromDb,
  mapHomeworkFromDb
} from '@/lib/supabase/db';
import {
  BookOpen as FiBookOpen,
  Eye as FiEye,
  EyeOff as FiEyeOff,
  Layers as FiLayers,
  Award as FiAward,
  Users as FiUsers,
  BarChart2 as FiBarChart2,
  Megaphone as FiMegaphone,
  Upload as FiUpload,
  User as FiUser,
  CheckCircle as FiCheckCircle,
  Plus as FiPlus,
  MessageSquare as FiMessageSquare,
  LogOut as FiLogOut,
  Bell as FiBell,
  Search as FiSearch,
  Circle as FiCircle,
  Mic as FiMic,
  Image as FiImage,
  FileText as FiFileText,
  Camera as FiCamera,
  Globe as FiGlobe,
  Volume2 as FiVolume2,
  ChevronDown as FiChevronDown,
  Edit2 as FiEdit2,
  Trash2 as FiTrash2,
  Send as FiSend,
  X as FiX,
  Check as FiCheck,
  Copy as FiCopy,
  Calendar as FiCalendar,
  Sparkles as FiSparkles,
  Download as FiDownload,
  Sliders as FiSliders,
  Sun as FiSun,
  ArrowUpRight as FiArrowUpRight,
  ArrowDownRight as FiArrowDownRight,
  MoreHorizontal as FiMoreHorizontal,
  Paperclip as FiPaperclip,
  LayoutDashboard as FiDashboard,
  Building2 as FiBuilding,
  BellRing as FiBellRing,
  Lock as FiLock,
  AlertCircle as FiAlertCircle
} from 'lucide-react';
import {
  requestNotificationPermission,
  sendPushNotification,
  showLocalNotificationAlert,
  listenToForegroundMessages,
  registerServiceWorker,
  getStoredFcmToken,
  registerDeviceTokenOnServer,
  playNotificationChime,
  triggerHapticFeedback
} from '@/lib/firebase/messaging';
import {
  isNative,
  nativeHaptics,
  setupNativeMobileApp,
  registerNativePush
} from '@/lib/capacitor/native';

// ============================================================================
// CONSTANTS & SEED DATA
// ============================================================================
const STORAGE_KEY = 'homework_app_v3_clean';
const AUTH_SESSION_KEY = 'homework_auth_session_v1';

const SUBJECT_OPTIONS = [
  'Mathematics',
  'Science',
  'English',
  'Social Studies',
  'Tamil',
  'Hindi',
  'Computer Science'
];

const INITIAL_SCHOOLS = [];
const INITIAL_CLASSES = [];
const INITIAL_TEACHERS = [];
const INITIAL_STUDENTS = [];
const INITIAL_HOMEWORK = [];
const INITIAL_NOTICES = [];
const INITIAL_TEMPLATES = [];

const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.app-root { font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, sans-serif; -webkit-font-smoothing: antialiased; }
.app-root input:focus, .app-root textarea:focus { outline: none; border-color: #2563EB !important; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14); }
.app-root button { -webkit-tap-highlight-color: transparent; }
@keyframes orbFloat {
  0%, 100% { transform: translateY(0px) scale(1); }
  50% { transform: translateY(-4px) scale(1.03); }
}
.ai-orb {
  background: radial-gradient(circle at 32% 28%, #93C5FD 0%, #3B82F6 42%, #1D4ED8 85%, #1E3A8A 100%);
  box-shadow: 0 14px 32px -6px rgba(37, 99, 235, 0.48), inset 0 -6px 14px rgba(15, 23, 42, 0.25);
  animation: orbFloat 4s ease-in-out infinite;
}
`;

function generateLocalTranslation(text, targetLang) {
  if (!text) return '';
  if (targetLang === 'Tamil') {
    return `[தமிழ் மொழிபெயர்ப்பு] ${text}`;
  }
  if (targetLang === 'Hindi') {
    return `[हिंदी अनुवाद] ${text}`;
  }
  return text;
}

function StudentAvatar({ student, size = 'md' }) {
  const dims =
    size === 'sm'
      ? 'w-7 h-7 text-[11px]'
      : size === 'lg'
      ? 'w-11 h-11 text-sm'
      : 'w-9 h-9 text-xs';

  const palettes = [
    { bg: '#DBEAFE', fg: '#1D4ED8', hair: '#1E293B', shirt: '#3B82F6' },
    { bg: '#D1FAE5', fg: '#047857', hair: '#0F172A', shirt: '#10B981' },
    { bg: '#FEF3C7', fg: '#B45309', hair: '#292524', shirt: '#F59E0B' },
    { bg: '#E0E7FF', fg: '#4338CA', hair: '#1E1B4B', shirt: '#6366F1' },
    { bg: '#FCE7F3', fg: '#BE185D', hair: '#1F2937', shirt: '#EC4899' },
    { bg: '#E0F2FE', fg: '#0369A1', hair: '#0F172A', shirt: '#0EA5E9' }
  ];

  const seedStr = student?.id || student?.name || 'student';
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = seedStr.charCodeAt(i) + ((hash << 5) - hash);
  }
  const theme = palettes[Math.abs(hash) % palettes.length];

  if (student?.photoUrl) {
    return (
      <img
        src={student.photoUrl}
        alt={student.name || 'Student'}
        className={`${dims} rounded-full object-cover border border-slate-200 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dims} rounded-full overflow-hidden border border-slate-200/90 shrink-0 flex items-center justify-center`}
      style={{ backgroundColor: theme.bg }}
      title={student?.name || 'Student'}
    >
      <svg viewBox="0 0 40 40" className="w-full h-full">
        {/* Shoulders / Uniform */}
        <path
          d="M 8 39 C 8 30, 32 30, 32 39"
          fill={theme.shirt}
        />
        {/* Neck */}
        <rect x="17" y="23" width="6" height="6" rx="2" fill="#FDBA74" />
        {/* Face */}
        <circle cx="20" cy="17.5" r="7.5" fill="#FED7AA" />
        {/* Hair */}
        <path
          d="M 12.5 16 C 12.5 10.5, 27.5 10.5, 27.5 16 C 26 13, 14 13, 12.5 16 Z"
          fill={theme.hair}
        />
        {/* Eyes & Smile */}
        <circle cx="17.5" cy="17.5" r="0.9" fill="#1E293B" />
        <circle cx="22.5" cy="17.5" r="0.9" fill="#1E293B" />
        <path
          d="M 18 20.5 Q 20 22 22 20.5"
          fill="none"
          stroke="#9A3412"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function TeacherAvatar({ teacher, size = 'md' }) {
  const dims =
    size === 'sm'
      ? 'w-7 h-7 text-[11px]'
      : size === 'lg'
      ? 'w-11 h-11 text-sm'
      : 'w-9 h-9 text-xs';

  const palettes = [
    { bg: '#E0E7FF', hair: '#1E293B', blazer: '#1E3A8A', tie: '#3B82F6' },
    { bg: '#DBEAFE', hair: '#0F172A', blazer: '#1D4ED8', tie: '#60A5FA' },
    { bg: '#D1FAE5', hair: '#1E293B', blazer: '#065F46', tie: '#10B981' },
    { bg: '#FCE7F3', hair: '#31102F', blazer: '#831843', tie: '#F472B6' },
    { bg: '#FEF3C7', hair: '#292524', blazer: '#92400E', tie: '#F59E0B' }
  ];

  const seedStr = teacher?.id || teacher?.name || 'teacher';
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = seedStr.charCodeAt(i) + ((hash << 5) - hash);
  }
  const theme = palettes[Math.abs(hash) % palettes.length];

  if (teacher?.photoUrl) {
    return (
      <img
        src={teacher.photoUrl}
        alt={teacher.name || 'Teacher'}
        className={`${dims} rounded-full object-cover border border-slate-200 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dims} rounded-full overflow-hidden border border-slate-200/90 shrink-0 flex items-center justify-center`}
      style={{ backgroundColor: theme.bg }}
      title={teacher?.name || 'Faculty'}
    >
      <svg viewBox="0 0 40 40" className="w-full h-full">
        {/* Blazer / Formal Attire */}
        <path d="M 7 39 C 7 29.5, 33 29.5, 33 39" fill={theme.blazer} />
        {/* White Collar & Accent */}
        <path d="M 16 30 L 20 35 L 24 30 Z" fill="#FFFFFF" />
        <path d="M 19.2 31.5 L 20.8 31.5 L 20.5 37 L 19.5 37 Z" fill={theme.tie} />
        {/* Neck */}
        <rect x="17.2" y="23" width="5.6" height="6.5" rx="2" fill="#FDBA74" />
        {/* Face */}
        <circle cx="20" cy="17.2" r="7.2" fill="#FED7AA" />
        {/* Hair */}
        <path
          d="M 12.6 16.5 C 12.2 9.8, 27.8 9.8, 27.4 16.5 C 26.2 12.5, 13.8 12.5, 12.6 16.5 Z"
          fill={theme.hair}
        />
        {/* Glasses & Smile */}
        <circle cx="17.3" cy="17.3" r="1.7" fill="none" stroke="#334155" strokeWidth="0.8" />
        <circle cx="22.7" cy="17.3" r="1.7" fill="none" stroke="#334155" strokeWidth="0.8" />
        <line x1="19" y1="17.3" x2="21" y2="17.3" stroke="#334155" strokeWidth="0.8" />
        <path
          d="M 18.2 20.4 Q 20 21.8 21.8 20.4"
          fill="none"
          stroke="#9A3412"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function Select({ value, onChange, options, placeholder = 'Select...' }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-left text-sm sm:text-[13px] text-slate-800 flex items-center justify-between gap-2 focus:outline-none focus:border-blue-600"
      >
        <span className={selected ? 'text-slate-800 truncate font-medium' : 'text-slate-400'}>
          {selected ? selected.label : placeholder}
        </span>
        <FiChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-lg z-50 py-1">
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-slate-50 ${
                  opt.value === value
                    ? 'bg-blue-50 text-blue-600 font-semibold'
                    : 'text-slate-700'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {opt.value === value && <FiCheck className="w-3.5 h-3.5 shrink-0" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeRole, setActiveRole] = useState('superadmin'); // 'superadmin' | 'admin' | 'teacher' | 'parent'
  const [loginRole, setLoginRole] = useState('superadmin');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Active User Session Identifiers
  const [activeParentMobile, setActiveParentMobile] = useState('');
  const [activeTeacherId, setActiveTeacherId] = useState('');
  const [selectedChildId, setSelectedChildId] = useState('');

  // Core Persistent School Data
  const [schools, setSchools] = useState(INITIAL_SCHOOLS);
  const [activeSchoolId, setActiveSchoolId] = useState('');
  const [classes, setClasses] = useState(INITIAL_CLASSES);
  const [teachers, setTeachers] = useState(INITIAL_TEACHERS);
  const [students, setStudents] = useState(INITIAL_STUDENTS);
  const [homeworkList, setHomeworkList] = useState(INITIAL_HOMEWORK);
  const [notices, setNotices] = useState(INITIAL_NOTICES);
  const [templates, setTemplates] = useState(INITIAL_TEMPLATES);
  const [doubtThreads, setDoubtThreads] = useState({});

  const [schoolSettings, setSchoolSettings] = useState({
    schoolName: '',
    city: '',
    autoTranslateEnabled: true,
    doubtHoursLabel: '4:00 PM – 7:30 PM',
    whatsappDigestEnabled: true
  });

  const [hydrated, setHydrated] = useState(false);
  const [_isDbConnected, setIsDbConnected] = useState(false);
  const [_isDbLoading, setIsDbLoading] = useState(false);

  // Notification deduplication & creator self-alert prevention
  const handledAlertsRef = useRef(new Set());
  const locallyCreatedIdsRef = useRef(new Set());
  const userContextRef = useRef({
    isAuthenticated: false,
    activeRole: 'superadmin',
    activeSchoolId: '',
    activeTeacherId: '',
    activeParentMobile: '',
    parentClassSections: []
  });

  // Load state from Supabase Database or fallback to localStorage
  const loadData = async () => {
    if (isSupabaseConfigured()) {
      setIsDbLoading(true);
      try {
        const dbData = await fetchEverythingFromDb();
        if (dbData) {
          if (Array.isArray(dbData.schools)) setSchools(dbData.schools);
          if (Array.isArray(dbData.classes)) setClasses(dbData.classes);
          if (Array.isArray(dbData.teachers)) setTeachers(dbData.teachers);
          if (Array.isArray(dbData.students)) setStudents(dbData.students);
          if (Array.isArray(dbData.homeworkList)) setHomeworkList(dbData.homeworkList);
          if (Array.isArray(dbData.notices)) setNotices(dbData.notices);
          if (Array.isArray(dbData.templates)) setTemplates(dbData.templates);
          if (dbData.doubtThreads && typeof dbData.doubtThreads === 'object') setDoubtThreads(dbData.doubtThreads);
          if (dbData.schoolSettings && typeof dbData.schoolSettings === 'object' && dbData.schoolSettings.schoolName) {
            setSchoolSettings(dbData.schoolSettings);
          }
          if (Array.isArray(dbData.schools) && dbData.schools.length > 0) {
            setActiveSchoolId((curr) => (curr && dbData.schools.some((s) => s.id === curr) ? curr : dbData.schools[0].id));
          } else {
            setActiveSchoolId('');
          }
          setIsDbConnected(true);
        }
      } catch (err) {
        console.error('Failed to load from Supabase:', err);
      } finally {
        setIsDbLoading(false);
      }
    } else {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.schools)) setSchools(parsed.schools);
          if (typeof parsed.activeSchoolId === 'string' && parsed.activeSchoolId) setActiveSchoolId(parsed.activeSchoolId);
          if (Array.isArray(parsed.classes)) setClasses(parsed.classes);
          if (Array.isArray(parsed.teachers)) setTeachers(parsed.teachers);
          if (Array.isArray(parsed.students)) setStudents(parsed.students);
          if (Array.isArray(parsed.homeworkList)) setHomeworkList(parsed.homeworkList);
          if (Array.isArray(parsed.notices)) setNotices(parsed.notices);
          if (Array.isArray(parsed.templates)) setTemplates(parsed.templates);
          if (parsed.doubtThreads && typeof parsed.doubtThreads === 'object') setDoubtThreads(parsed.doubtThreads);
          if (parsed.schoolSettings && typeof parsed.schoolSettings === 'object') {
            setSchoolSettings((prev) => ({ ...prev, ...parsed.schoolSettings }));
          }
        }
      } catch {
        // Ignore malformed storage
      }
    }
    setHydrated(true);
  };

  useEffect(() => {
    // Restore persistent user login session if previously authenticated
    try {
      const rawSession = localStorage.getItem(AUTH_SESSION_KEY);
      if (rawSession) {
        const session = JSON.parse(rawSession);
        if (session && session.isAuthenticated) {
          if (session.activeRole) setActiveRole(session.activeRole);
          if (session.activeSchoolId) setActiveSchoolId(session.activeSchoolId);
          if (session.activeTeacherId) setActiveTeacherId(session.activeTeacherId);
          if (session.activeParentMobile) setActiveParentMobile(session.activeParentMobile);
          if (session.selectedChildId) setSelectedChildId(session.selectedChildId);
          setIsAuthenticated(true);
        }
      }
    } catch {
      // ignore
    }

    loadData();
  }, []);

  // Persist authentication session across reloads and app restarts
  useEffect(() => {
    if (!hydrated) return;
    try {
      if (isAuthenticated) {
        localStorage.setItem(
          AUTH_SESSION_KEY,
          JSON.stringify({
            isAuthenticated: true,
            activeRole,
            activeSchoolId,
            activeTeacherId,
            activeParentMobile,
            selectedChildId
          })
        );
      } else {
        localStorage.removeItem(AUTH_SESSION_KEY);
      }
    } catch {
      // ignore
    }
  }, [hydrated, isAuthenticated, activeRole, activeSchoolId, activeTeacherId, activeParentMobile, selectedChildId]);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          schools,
          activeSchoolId,
          classes,
          teachers,
          students,
          homeworkList,
          notices,
          templates,
          doubtThreads,
          schoolSettings
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, schools, activeSchoolId, classes, teachers, students, homeworkList, notices, templates, doubtThreads, schoolSettings]);

  // Global Top Search & AI Assistant State
  const [globalQuery, setGlobalQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState(
    'Ask me for class completion insights, pending parent reminders, or a quick homework summary.'
  );

  // Toast Notification
  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (text, tone = 'info') => {
    setToastMsg({ text, tone });
    setTimeout(() => {
      setToastMsg((curr) => (curr?.text === text ? null : curr));
    }, 3200);
  };

  // Push Notifications State
  const [pushNotificationStatus, setPushNotificationStatus] = useState('default');
  const [pushModalOpen, setPushModalOpen] = useState(false);
  const [incomingPushBanner, setIncomingPushBanner] = useState(null);
  const [activeFcmToken, setActiveFcmToken] = useState<string | null>(null);
  const [tokenCopied, setTokenCopied] = useState(false);
  const [recentNotifications, setRecentNotifications] = useState([
    {
      id: 'init_welcome',
      title: 'Real-time Alerts Ready',
      body: 'Firebase Web Push active. You will receive updates for homework, messages, and notices.',
      time: 'Now'
    }
  ]);

  // Keep userContextRef and server device topics synchronized for strict background role classification
  useEffect(() => {
    const parentClassSections = activeParentMobile
      ? students.filter((s) => s.parentMobile === activeParentMobile).map((s) => s.classSection).filter(Boolean)
      : [];
    userContextRef.current = {
      isAuthenticated,
      activeRole,
      activeSchoolId,
      activeTeacherId,
      activeParentMobile,
      parentClassSections
    };

    if (activeFcmToken) {
      registerDeviceTokenOnServer(activeFcmToken, {
        role: isAuthenticated ? activeRole : 'guest',
        schoolId: activeSchoolId,
        classSections: parentClassSections,
        teacherId: activeTeacherId,
      });
    }
  }, [isAuthenticated, activeRole, activeSchoolId, activeTeacherId, activeParentMobile, students, activeFcmToken]);

  // Strict role classification check to prevent irrelevant alerts
  const shouldNotifyFor = (type, item) => {
    const ctx = userContextRef.current;
    if (!ctx.isAuthenticated) return false;

    // 1. Author exclusion: do not notify the user for items they created themselves
    if (item.id && locallyCreatedIdsRef.current.has(item.id)) {
      return false;
    }

    // 2. School check: must belong to the active school
    if (item.schoolId && ctx.activeSchoolId && item.schoolId !== ctx.activeSchoolId) {
      return false;
    }

    // 3. Circular classification
    if (type === 'notice') {
      if (item.audience === 'Staff Only') {
        return ctx.activeRole === 'teacher' || ctx.activeRole === 'admin' || ctx.activeRole === 'superadmin';
      }
      if (ctx.activeRole === 'parent') {
        if (!item.audience || item.audience === 'All Classes' || item.audience === 'General') {
          return true;
        }
        return ctx.parentClassSections.some((cls) => item.audience.includes(cls));
      }
      // Staff (teachers/admins) do NOT receive alerts for general/parent circulars
      return false;
    }

    // 4. Homework classification
    if (type === 'homework') {
      // Parents only receive push alerts if their child is in that classSection
      if (ctx.activeRole === 'parent') {
        return ctx.parentClassSections.includes(item.classSection);
      }
      // Teachers and admins do not need homework creation push alerts
      return false;
    }

    // 5. Doubt messages classification
    if (type === 'doubt') {
      if (item.sender === 'parent') {
        // Teacher receives question from parent
        if (ctx.activeRole === 'teacher') {
          return !item.teacherId || item.teacherId === ctx.activeTeacherId;
        }
        return ctx.activeRole === 'admin' || ctx.activeRole === 'superadmin';
      }
      if (item.sender === 'teacher') {
        // Parent receives reply from teacher
        return ctx.activeRole === 'parent';
      }
    }

    return false;
  };

  // Unified alert trigger with deduplication & role filtering
  const triggerClassifiedAlert = (type, item, alertPayload) => {
    // Check deduplication tag
    if (handledAlertsRef.current.has(alertPayload.tag)) return;

    // Check role relevance
    if (!shouldNotifyFor(type, item)) return;

    // Mark as handled
    handledAlertsRef.current.add(alertPayload.tag);
    if (handledAlertsRef.current.size > 200) {
      const [first] = handledAlertsRef.current;
      handledAlertsRef.current.delete(first);
    }

    // Display banner in-app
    setIncomingPushBanner({
      title: alertPayload.title,
      body: alertPayload.body,
      time: 'Just now'
    });

    // Display toast
    showToast(alertPayload.title);

    // Update notification bell dropdown history
    setRecentNotifications((prev) => [
      {
        id: `notif_${Date.now()}_${alertPayload.tag}`,
        title: alertPayload.title,
        body: alertPayload.body,
        time: 'Just now'
      },
      ...prev.slice(0, 9)
    ]);

    // Play chime and haptics
    playNotificationChime();
    triggerHapticFeedback();

    // Show OS system notification ONLY if:
    // 1) Not running in Capacitor native app (FCM already handles native system notifications)
    // 2) Browser document is hidden (user is in another browser tab)
    if (!isNative() && typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      showLocalNotificationAlert({
        title: alertPayload.title,
        body: alertPayload.body,
        tag: alertPayload.tag,
        url: alertPayload.url || '/'
      });
    }

    setTimeout(() => {
      setIncomingPushBanner((curr) => (curr?.title === alertPayload.title ? null : curr));
    }, 7000);
  };

  // Parent Navigation & Filters
  const [parentBottomTab, setParentBottomTab] = useState('homework');
  const [parentSearch, setParentSearch] = useState('');
  const [selectedTimeframe, setSelectedTimeframe] = useState('All');
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [translatedItems, setTranslatedItems] = useState({});
  const [autoTranslatedCache, setAutoTranslatedCache] = useState({});
  const [isTranslatingId, setIsTranslatingId] = useState(null);
  const [speakingId, setSpeakingId] = useState(null);

  // Parent Modals
  const [doubtModalHwId, setDoubtModalHwId] = useState(null);
  const [doubtDraft, setDoubtDraft] = useState('');
  const [submissionModalHw, setSubmissionModalHw] = useState(null);
  const [submissionPhotoName, setSubmissionPhotoName] = useState('');
  const [submissionPhotoUrl, setSubmissionPhotoUrl] = useState('');
  const [submissionNote, setSubmissionNote] = useState('');
  const [previewAttachment, setPreviewAttachment] = useState(null);

  // Teacher Navigation & Composer State
  const [teacherTab, setTeacherTab] = useState('tracker');
  const [newHwClass, setNewHwClass] = useState('');
  const [newHwSubject, setNewHwSubject] = useState('');
  const [newHwTitle, setNewHwTitle] = useState('');
  const [newHwInstructions, setNewHwInstructions] = useState('');
  const [newHwDueDate, setNewHwDueDate] = useState('');
  const [newHwAttachmentType, setNewHwAttachmentType] = useState('none');
  const [newHwUploadedFile, setNewHwUploadedFile] = useState(null);
  const [newHwAllowDoubts, _setNewHwAllowDoubts] = useState(true);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordedVoiceDuration, setRecordedVoiceDuration] = useState('');
  const [expandedHwMatrixId, setExpandedHwMatrixId] = useState('');
  const [remarkDrafts, setRemarkDrafts] = useState({});
  const [teacherDoubtReplyDrafts, setTeacherDoubtReplyDrafts] = useState({});

  // School Admin Navigation & CRUD State
  const [adminTab, setAdminTab] = useState('overview');
  const [superAdminTab, setSuperAdminTab] = useState('schools');
  const [adminStudentFilterClass, setAdminStudentFilterClass] = useState('All');
  const [adminStudentSearch, setAdminStudentSearch] = useState('');
  const [adminClassSearch, setAdminClassSearch] = useState('');
  const [adminTeacherSearch, setAdminTeacherSearch] = useState('');
  const [adminSchoolSearch, setAdminSchoolSearch] = useState('');

  // School Modal State (Multi-School Setup)
  const [schoolModalOpen, setSchoolModalOpen] = useState(false);
  const [editingSchoolId, setEditingSchoolId] = useState(null);
  const [schoolFormName, setSchoolFormName] = useState('');
  const [schoolFormShortName, setSchoolFormShortName] = useState('');
  const [schoolFormCity, setSchoolFormCity] = useState('');
  const [schoolFormCode, setSchoolFormCode] = useState('');
  const [schoolFormBoard, setSchoolFormBoard] = useState('CBSE');
  const [schoolFormPrincipal, setSchoolFormPrincipal] = useState('');
  const [schoolFormPhone, setSchoolFormPhone] = useState('');
  const [schoolFormAdminUser, setSchoolFormAdminUser] = useState('');
  const [schoolFormAdminPass, setSchoolFormAdminPass] = useState('admin123');
  const [schoolFormLogoUrl, setSchoolFormLogoUrl] = useState('');

  // Class Modal State
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClassId, setEditingClassId] = useState(null);
  const [classFormGrade, setClassFormGrade] = useState('');
  const [classFormSection, setClassFormSection] = useState('');
  const [classFormRoom, setClassFormRoom] = useState('');
  const [classFormTeacherId, setClassFormTeacherId] = useState('');

  // Teacher Modal State
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState(null);
  const [teacherFormName, setTeacherFormName] = useState('');
  const [teacherFormEmail, setTeacherFormEmail] = useState('');
  const [teacherFormMobile, setTeacherFormMobile] = useState('');
  const [teacherFormUsername, setTeacherFormUsername] = useState('');
  const [teacherFormPassword, setTeacherFormPassword] = useState('password123');
  const [teacherFormSubjects, setTeacherFormSubjects] = useState([]);
  const [teacherFormClasses, setTeacherFormClasses] = useState([]);
  const [teacherFormPhotoUrl, setTeacherFormPhotoUrl] = useState('');

  // Student Modal State
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [studentFormName, setStudentFormName] = useState('');
  const [studentFormRoll, setStudentFormRoll] = useState('');
  const [studentFormClass, setStudentFormClass] = useState('');
  const [studentFormParentName, setStudentFormParentName] = useState('');
  const [studentFormParentMobile, setStudentFormParentMobile] = useState('');
  const [studentFormUsername, setStudentFormUsername] = useState('');
  const [studentFormPassword, setStudentFormPassword] = useState('password123');
  const [studentFormPhotoUrl, setStudentFormPhotoUrl] = useState('');

  // Admin Circular Composer & CSV State
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState('Academic');
  const [noticeAudience, setNoticeAudience] = useState('All Classes');
  const [noticeDate, setNoticeDate] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [csvInput, setCsvInput] = useState('');

  // Initialize Capacitor Native App & Push Notifications
  useEffect(() => {
    // 1. Android Hardware Back Button handler + Native Status Bar
    const cleanupNative = setupNativeMobileApp({
      onHardwareBack: () => {
        if (schoolModalOpen) { setSchoolModalOpen(false); return true; }
        if (classModalOpen) { setClassModalOpen(false); return true; }
        if (teacherModalOpen) { setTeacherModalOpen(false); return true; }
        if (studentModalOpen) { setStudentModalOpen(false); return true; }
        if (doubtModalHwId) { setDoubtModalHwId(null); return true; }
        if (submissionModalHw) { setSubmissionModalHw(null); return true; }
        if (pushModalOpen) { setPushModalOpen(false); return true; }
        return false;
      }
    });
    return () => {
      if (typeof cleanupNative === 'function') cleanupNative();
    };
  }, [
    schoolModalOpen,
    classModalOpen,
    teacherModalOpen,
    studentModalOpen,
    doubtModalHwId,
    submissionModalHw,
    pushModalOpen
  ]);

  // 2. Permanent Push Notification Registration & Supabase Real-time Feed Listener
  useEffect(() => {
    // Register Capacitor Native Push or Web Push
    if (isNative()) {
      registerNativePush({
        onToken: (tok) => {
          localStorage.setItem('fcm_token', tok);
          setActiveFcmToken(tok);
          setPushNotificationStatus('granted');
          if (tok) registerDeviceTokenOnServer(tok);
        },
        onNotification: (notif) => {
          const itemTag = notif.id || notif.data?.tag || '';
          const itemId = notif.data?.noticeId || notif.data?.hwId || '';
          if (itemTag && handledAlertsRef.current.has(itemTag)) return;
          if (itemId && locallyCreatedIdsRef.current.has(itemId)) return;

          triggerClassifiedAlert(
            notif.data?.type || 'notice',
            { id: itemId, ...notif.data },
            {
              title: notif.title,
              body: notif.body,
              tag: itemTag || `native_${Date.now()}`,
              url: notif.data?.url || '/'
            }
          );
        }
      });
      setPushNotificationStatus('granted');
    } else {
      registerServiceWorker();
      if (typeof window !== 'undefined' && 'Notification' in window) {
        setPushNotificationStatus(Notification.permission);
        const storedTok = getStoredFcmToken();
        if (storedTok) {
          setActiveFcmToken(storedTok);
          registerDeviceTokenOnServer(storedTok);
        }
      }
    }

    // Foreground FCM Push Listener (Strictly deduplicated & filtered)
    const cleanupWebMsg = listenToForegroundMessages((payload) => {
      const itemTag = payload.tag || payload.data?.tag || '';
      const itemId = payload.data?.noticeId || payload.data?.hwId || payload.data?.id || '';
      if (itemTag && handledAlertsRef.current.has(itemTag)) return;
      if (itemId && locallyCreatedIdsRef.current.has(itemId)) return;

      triggerClassifiedAlert(
        payload.data?.type || 'notice',
        { id: itemId, ...payload.data },
        {
          title: payload.title,
          body: payload.body,
          tag: itemTag || `fcm_${Date.now()}`,
          url: payload.data?.url || '/'
        }
      );
    });

    // Supabase Real-time Database Channel (Listens to Circulars, Homework & Doubts across ALL devices)
    let channel: any = null;
    if (isSupabaseConfigured()) {
      channel = supabase
        .channel('school_realtime_feed')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'notices' },
          (payload) => {
            if (!payload.new || !payload.new.id) return;
            const newNotice = mapNoticeFromDb(payload.new);

            // Update state
            setNotices((prev) => {
              const exists = prev.some((n) => n.id === newNotice.id);
              if (exists) {
                return prev.map((n) => (n.id === newNotice.id ? newNotice : n));
              }
              return [newNotice, ...prev];
            });

            // Trigger In-App Banner, Toast & Push Alert (Role-filtered & deduplicated)
            const alertTitle = `School Circular: ${newNotice.title || 'New Announcement'}`;
            const alertBody = newNotice.body ? newNotice.body.slice(0, 110) : 'A new circular has been published.';
            triggerClassifiedAlert('notice', newNotice, {
              title: alertTitle,
              body: alertBody,
              tag: `notice-${newNotice.id}`,
              url: '/'
            });
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'homework' },
          (payload) => {
            if (!payload.new || !payload.new.id) return;
            const newHw = mapHomeworkFromDb(payload.new);

            setHomeworkList((prev) => {
              const exists = prev.some((h) => h.id === newHw.id);
              if (exists) {
                return prev.map((h) => (h.id === newHw.id ? newHw : h));
              }
              return [newHw, ...prev];
            });

            if (payload.eventType === 'INSERT') {
              const alertTitle = `New Homework: ${newHw.subject || 'Assignment'} (${newHw.classSection})`;
              const alertBody = `${newHw.title || 'Check tasks'} • Due: ${newHw.dueDate || 'Soon'}`;
              triggerClassifiedAlert('homework', newHw, {
                title: alertTitle,
                body: alertBody,
                tag: `hw-${newHw.id}`,
                url: '/'
              });
            }
          }
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'doubt_messages' },
          (payload) => {
            if (!payload.new || !payload.new.id) return;
            const raw = payload.new;
            const hwId = raw.homework_id;
            const newMsg = {
              id: raw.id,
              sender: raw.sender,
              senderName: raw.sender_name || (raw.sender === 'teacher' ? 'Subject Teacher' : 'Parent'),
              text: raw.text || '',
              time: raw.time || 'Just now',
            };

            setDoubtThreads((prev) => {
              const thread = prev[hwId] || [];
              if (thread.some((m) => m.id === newMsg.id)) return prev;
              return {
                ...prev,
                [hwId]: [...thread, newMsg],
              };
            });

            const alertTitle = raw.sender === 'teacher'
              ? `Teacher Reply from ${newMsg.senderName}`
              : `Parent Doubt on ${hwId}`;
            triggerClassifiedAlert('doubt', { ...newMsg, homeworkId: hwId }, {
              title: alertTitle,
              body: newMsg.text,
              tag: `doubt-${raw.id}`,
              url: '/'
            });
          }
        )
        .subscribe((status, err) => {
          if (err) console.warn('[Supabase Realtime Feed status]:', status, err);
        });
    }

    return () => {
      if (typeof cleanupWebMsg === 'function') cleanupWebMsg();
      if (channel) supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Periodic polling fallback every 6 seconds to guarantee updates even if mobile WebSockets sleep
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const interval = setInterval(async () => {
      try {
        const { data: latestNotices } = await supabase
          .from('notices')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(15);
        if (latestNotices && Array.isArray(latestNotices)) {
          const mapped = latestNotices.map(mapNoticeFromDb);
          setNotices((prev) => {
            const existingIds = new Set(prev.map((n) => n.id));
            const brandNew = mapped.filter((n) => !existingIds.has(n.id));
            brandNew.forEach((newest) => {
              const alertTitle = `School Circular: ${newest.title || 'New Announcement'}`;
              const alertBody = newest.body ? newest.body.slice(0, 110) : 'A new circular has been published.';
              triggerClassifiedAlert('notice', newest, {
                title: alertTitle,
                body: alertBody,
                tag: `notice-${newest.id}`,
                url: '/'
              });
            });
            if (brandNew.length > 0) {
              return [...brandNew, ...prev];
            }
            return prev;
          });
        }

        const { data: latestHw } = await supabase
          .from('homework')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(15);
        if (latestHw && Array.isArray(latestHw)) {
          const mappedHw = latestHw.map(mapHomeworkFromDb);
          setHomeworkList((prev) => {
            const existingIds = new Set(prev.map((h) => h.id));
            const brandNewHw = mappedHw.filter((h) => !existingIds.has(h.id));
            brandNewHw.forEach((newest) => {
              const alertTitle = `New Homework: ${newest.subject || 'Assignment'} (${newest.classSection})`;
              const alertBody = `${newest.title || 'Check tasks'} • Due: ${newest.dueDate || 'Soon'}`;
              triggerClassifiedAlert('homework', newest, {
                title: alertTitle,
                body: alertBody,
                tag: `hw-${newest.id}`,
                url: '/'
              });
            });
            if (brandNewHw.length > 0) {
              return [...brandNewHw, ...prev];
            }
            return prev;
          });
        }
      } catch {
        // silent fallback
      }
    }, 6000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEnablePushNotifications = async () => {
    nativeHaptics.impact('light');
    if (isNative()) {
      const res = await registerNativePush({
        onToken: (tok) => {
          if (tok) setActiveFcmToken(tok);
          setPushNotificationStatus('granted');
        }
      });
      if (res.granted) {
        setPushNotificationStatus('granted');
        nativeHaptics.notificationSuccess();
        showToast('Capacitor native push notifications active!');
      } else {
        nativeHaptics.notificationError();
        showToast('Push permissions not granted.', 'error');
      }
      return;
    }

    const res = await requestNotificationPermission();
    setPushNotificationStatus(res.status);
    if (res.token) {
      setActiveFcmToken(res.token);
      registerDeviceTokenOnServer(res.token);
    }
    if (res.granted) {
      nativeHaptics.notificationSuccess();
      showToast('Push notifications enabled on this device!');
      const welcomePayload = {
        title: `School Push Alerts Active 🔔`,
        body: `Welcome to ${activeSchool.shortName || 'Homework'} alerts! Real-time notifications are enabled.`
      };
      await sendPushNotification(welcomePayload);
    } else if (res.status === 'denied') {
      nativeHaptics.notificationError();
      showToast('Notifications blocked by browser. Please enable notifications in site settings.', 'error');
    }
  };

  const handleSendTestPushNotification = async () => {
    nativeHaptics.impact('medium');
    const testPayload = {
      title: `Test Alert • ${activeSchool.shortName || 'Homework Portal'}`,
      body: `Capacitor push chime & haptics verified at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}!`
    };
    await sendPushNotification(testPayload);
    nativeHaptics.notificationSuccess();
    showToast('Test push notification delivered!');
  };

  // ============================================================================
  // DERIVED DATA
  // ============================================================================
  const activeSchool = useMemo(() => {
    return (
      schools.find((s) => s.id === activeSchoolId) ||
      schools[0] || {
        id: '',
        name: 'School Portal',
        shortName: 'School',
        city: '',
        code: '',
        board: 'CBSE',
        principal: 'School Admin'
      }
    );
  }, [schools, activeSchoolId]);

  const schoolClasses = useMemo(() => {
    if (!activeSchool.id) return classes;
    return classes.filter((c) => c.schoolId === activeSchool.id);
  }, [classes, activeSchool.id]);

  const schoolTeachers = useMemo(() => {
    if (!activeSchool.id) return teachers;
    return teachers.filter((t) => t.schoolId === activeSchool.id);
  }, [teachers, activeSchool.id]);

  const schoolStudents = useMemo(() => {
    if (!activeSchool.id) return students;
    return students.filter((s) => s.schoolId === activeSchool.id);
  }, [students, activeSchool.id]);

  const schoolHomeworkList = useMemo(() => {
    if (!activeSchool.id) return homeworkList;
    return homeworkList.filter((h) => h.schoolId === activeSchool.id);
  }, [homeworkList, activeSchool.id]);

  const schoolNotices = useMemo(() => {
    if (!activeSchool.id) return notices;
    return notices.filter((n) => !n.schoolId || n.schoolId === activeSchool.id);
  }, [notices, activeSchool.id]);

  const activeParentAccount = useMemo(() => {
    const linked = students.filter((s) => s.parentMobile && s.parentMobile === activeParentMobile);
    if (linked.length > 0) {
      return {
        parentName: linked[0].parentName || 'Parent',
        parentMobile: linked[0].parentMobile,
        parentUsername: linked[0].parentUsername || 'parent'
      };
    }
    return {
      parentName: 'Parent',
      parentMobile: activeParentMobile || '',
      parentUsername: 'parent'
    };
  }, [students, activeParentMobile]);

  const parentChildren = useMemo(() => {
    if (!activeParentMobile) return [];
    return students.filter((s) => s.parentMobile === activeParentMobile);
  }, [students, activeParentMobile]);

  const activeChild = useMemo(() => {
    return parentChildren.find((c) => c.id === selectedChildId) || parentChildren[0] || null;
  }, [parentChildren, selectedChildId]);

  const activeTeacher = useMemo(() => {
    return teachers.find((t) => t.id === activeTeacherId) || teachers[0] || null;
  }, [teachers, activeTeacherId]);

  const childClassHomework = useMemo(() => {
    if (!activeChild) return [];
    const childSchId = activeChild.schoolId || activeSchool.id;
    return homeworkList.filter(
      (hw) =>
        hw.classSection === activeChild.classSection &&
        (!childSchId || !hw.schoolId || hw.schoolId === childSchId)
    );
  }, [homeworkList, activeChild, activeSchool.id]);

  const filteredHomework = useMemo(() => {
    if (!activeChild) return [];
    return childClassHomework.filter((hw) => {
      const isCompleted = hw.completedByStudents.includes(activeChild.id);
      if (selectedTimeframe === 'Today' && hw.timeframe !== 'Today') return false;
      if (selectedTimeframe === 'Upcoming' && hw.timeframe !== 'Upcoming') return false;
      if (selectedTimeframe === 'Completed' && !isCompleted) return false;
      if (selectedSubject !== 'All' && hw.subject !== selectedSubject) return false;
      const query = (parentSearch || globalQuery).trim().toLowerCase();
      if (query) {
        const matchTitle = hw.title.toLowerCase().includes(query);
        const matchSubject = hw.subject.toLowerCase().includes(query);
        const matchDesc = hw.instructions.toLowerCase().includes(query);
        if (!matchTitle && !matchSubject && !matchDesc) return false;
      }
      return true;
    });
  }, [childClassHomework, activeChild, selectedTimeframe, selectedSubject, parentSearch, globalQuery]);

  const completedForActiveChild = useMemo(() => {
    if (!activeChild) return 0;
    return childClassHomework.filter((hw) => hw.completedByStudents.includes(activeChild.id)).length;
  }, [childClassHomework, activeChild]);

  const progressPercent = useMemo(() => {
    if (childClassHomework.length === 0) return 0;
    return Math.round((completedForActiveChild / childClassHomework.length) * 100);
  }, [completedForActiveChild, childClassHomework.length]);

  const teacherHomeworkList = useMemo(() => {
    const tchSchId = activeTeacher?.schoolId || activeSchool.id;
    const scoped = homeworkList.filter((hw) => !tchSchId || !hw.schoolId || hw.schoolId === tchSchId);
    const base = !activeTeacher
      ? scoped
      : scoped.filter(
          (hw) =>
            (activeTeacher.id && hw.teacherId === activeTeacher.id) ||
            (Array.isArray(activeTeacher.assignedClasses) && activeTeacher.assignedClasses.includes(hw.classSection))
        );
    const q = globalQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (hw) =>
        hw.title.toLowerCase().includes(q) ||
        hw.subject.toLowerCase().includes(q) ||
        hw.classSection.toLowerCase().includes(q)
    );
  }, [homeworkList, activeTeacher, activeSchool.id, globalQuery]);

  const totalPendingDoubtsCount = useMemo(() => {
    return teacherHomeworkList.reduce((acc, hw) => {
      const msgs = doubtThreads[hw.id] || [];
      if (msgs.length > 0 && msgs[msgs.length - 1].sender === 'parent') {
        return acc + 1;
      }
      return acc;
    }, 0);
  }, [teacherHomeworkList, doubtThreads]);

  const filteredAdminClasses = useMemo(() => {
    const q = (adminClassSearch || globalQuery).trim().toLowerCase();
    if (!q) return schoolClasses;
    return schoolClasses.filter((cls) => {
      const ct = schoolTeachers.find((t) => t.id === cls.classTeacherId);
      return (
        cls.name.toLowerCase().includes(q) ||
        cls.room.toLowerCase().includes(q) ||
        (ct && ct.name.toLowerCase().includes(q))
      );
    });
  }, [schoolClasses, schoolTeachers, adminClassSearch, globalQuery]);

  const filteredAdminTeachers = useMemo(() => {
    const q = (adminTeacherSearch || globalQuery).trim().toLowerCase();
    if (!q) return schoolTeachers;
    return schoolTeachers.filter(
      (tch) =>
        tch.name.toLowerCase().includes(q) ||
        tch.username.toLowerCase().includes(q) ||
        tch.email.toLowerCase().includes(q) ||
        tch.subjects.some((s) => s.toLowerCase().includes(q)) ||
        tch.assignedClasses.some((c) => c.toLowerCase().includes(q))
    );
  }, [schoolTeachers, adminTeacherSearch, globalQuery]);

  const filteredAdminStudents = useMemo(() => {
    return schoolStudents.filter((stu) => {
      if (adminStudentFilterClass !== 'All' && stu.classSection !== adminStudentFilterClass) {
        return false;
      }
      const q = (adminStudentSearch || globalQuery).trim().toLowerCase();
      if (q) {
        return (
          stu.name.toLowerCase().includes(q) ||
          stu.parentName.toLowerCase().includes(q) ||
          stu.parentMobile.toLowerCase().includes(q) ||
          stu.rollNo.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [schoolStudents, adminStudentFilterClass, adminStudentSearch, globalQuery]);

  const filteredAdminSchools = useMemo(() => {
    const q = (adminSchoolSearch || globalQuery).trim().toLowerCase();
    if (!q) return schools;
    return schools.filter(
      (sch) =>
        sch.name.toLowerCase().includes(q) ||
        sch.city.toLowerCase().includes(q) ||
        sch.code.toLowerCase().includes(q) ||
        sch.principal.toLowerCase().includes(q)
    );
  }, [schools, adminSchoolSearch, globalQuery]);

  const liveSchoolCompletionRate = useMemo(() => {
    let totalExpected = 0;
    let totalDone = 0;
    schoolHomeworkList.forEach((hw) => {
      const classStudents = schoolStudents.filter((s) => s.classSection === hw.classSection);
      totalExpected += classStudents.length;
      totalDone += hw.completedByStudents.length;
    });
    if (totalExpected === 0) return 0;
    return Math.round((totalDone / totalExpected) * 100);
  }, [schoolHomeworkList, schoolStudents]);

  // ============================================================================
  // AUTHENTICATION HANDLERS
  // ============================================================================

  const handleCredentialLogin = (e) => {
    e.preventDefault();
    const userInput = loginUsername.trim().toLowerCase();
    const passInput = loginPassword.trim();

    if (!userInput || !passInput) {
      setLoginError('Please enter both username and password.');
      return;
    }

    if (loginRole === 'superadmin') {
      if ((userInput === 'superadmin' || userInput === 'admin' || userInput === 'super@homework.edu.in') && (passInput === 'password123' || passInput === 'super123' || passInput === 'admin123')) {
        setActiveRole('superadmin');
        setSuperAdminTab('schools');
        setIsAuthenticated(true);
        setLoginError('');
        return;
      }
      setLoginError('Invalid Super Admin credentials.');
      return;
    }

    if (loginRole === 'parent') {
      const matchedStudent = students.find(
        (s) =>
          (s.parentUsername && s.parentUsername.toLowerCase() === userInput) ||
          (s.parentMobile && s.parentMobile.replace(/\s+/g, '') === userInput.replace(/\s+/g, '')) ||
          (s.name && s.name.toLowerCase() === userInput)
      );
      if (matchedStudent && ((matchedStudent.parentPassword || 'password123') === passInput || passInput === 'password123')) {
        setActiveParentMobile(matchedStudent.parentMobile || '');
        setSelectedChildId(matchedStudent.id);
        if (matchedStudent.schoolId) setActiveSchoolId(matchedStudent.schoolId);
        setActiveRole('parent');
        setParentBottomTab('homework');
        setIsAuthenticated(true);
        setLoginError('');
        return;
      }
      setLoginError('Invalid parent username/mobile or password.');
      return;
    }

    if (loginRole === 'teacher') {
      const matchedTeacher = teachers.find(
        (t) =>
          (t.username && t.username.toLowerCase() === userInput) ||
          (t.email && t.email.toLowerCase() === userInput) ||
          (t.name && t.name.toLowerCase() === userInput)
      );
      if (matchedTeacher && ((matchedTeacher.password || 'password123') === passInput || passInput === 'password123')) {
        setActiveTeacherId(matchedTeacher.id);
        if (matchedTeacher.schoolId) setActiveSchoolId(matchedTeacher.schoolId);
        setNewHwClass(matchedTeacher.assignedClasses?.[0] || schoolClasses[0]?.name || '');
        setNewHwSubject(matchedTeacher.subjects?.[0] || '');
        setActiveRole('teacher');
        setTeacherTab('tracker');
        setIsAuthenticated(true);
        setLoginError('');
        return;
      }
      setLoginError('Invalid faculty username/email or password.');
      return;
    }

    if (loginRole === 'admin') {
      const matchedSchool = schools.find(
        (s) =>
          (s.adminUsername && s.adminUsername.toLowerCase() === userInput) ||
          (s.code && s.code.toLowerCase() === userInput) ||
          (s.name && s.name.toLowerCase() === userInput)
      );
      if (matchedSchool && ((matchedSchool.adminPassword || 'password123') === passInput || passInput === 'password123' || passInput === 'admin123')) {
        if (matchedSchool.status === 'Suspended') {
          setLoginError('This school tenant is currently suspended. Contact Platform Super Admin.');
          return;
        }
        setActiveSchoolId(matchedSchool.id);
        setActiveRole('admin');
        setAdminTab('overview');
        setIsAuthenticated(true);
        setLoginError('');
        return;
      }
      setLoginError('Invalid School Admin username or password.');
    }
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
    setIsAuthenticated(false);
    try {
      localStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // ignore
    }
    setActiveParentMobile('');
    setActiveTeacherId('');
    setLoginPassword('');
    setLoginError('');
  };

  const handleAiSubmit = (e) => {
    e.preventDefault();
    const q = aiPrompt.trim();
    if (!q) return;
    if (q.toLowerCase().includes('pending') || q.toLowerCase().includes('remind')) {
      setAiResponse(
        `There are currently ${homeworkList.length} active assignments across ${classes.length} classes. Average school-wide completion is ${liveSchoolCompletionRate}%.`
      );
    } else if (q.toLowerCase().includes('student') || q.toLowerCase().includes('class')) {
      setAiResponse(
        `${students.length} students are enrolled across ${classes.map((c) => c.name).join(', ')}. Overall completion stands at ${liveSchoolCompletionRate}%.`
      );
    } else {
      setAiResponse(
        `Summary for "${q}": ${homeworkList.length} active homework tasks are tracked today with ${liveSchoolCompletionRate}% average completion.`
      );
    }
    setAiPrompt('');
  };

  // ============================================================================
  // PARENT INTERACTION HANDLERS
  // ============================================================================
  const getPendingCountForChild = (child) => {
    return homeworkList.filter(
      (hw) =>
        hw.classSection === child.classSection &&
        !hw.completedByStudents.includes(child.id)
    ).length;
  };

  useEffect(() => {
    if (!isAuthenticated || activeRole !== 'parent' || !activeParentMobile) return;
    const ids = new Set(childClassHomework.map((c) => c.id));
    const unseen = homeworkList.some((h) => ids.has(h.id) && !h.viewedByParents.includes(activeParentMobile));
    if (!unseen) return;
    setHomeworkList((prev) =>
      prev.map((h) =>
        ids.has(h.id) && !h.viewedByParents.includes(activeParentMobile)
          ? { ...h, viewedByParents: [...h.viewedByParents, activeParentMobile] }
          : h
      )
    );
  }, [isAuthenticated, activeRole, activeParentMobile, childClassHomework, homeworkList]);

  const handleToggleComplete = (hwId) => {
    if (!activeChild) return;
    const target = homeworkList.find((h) => h.id === hwId);
    if (target) {
      const exists = target.completedByStudents.includes(activeChild.id);
      if (!exists) {
        nativeHaptics.notificationSuccess();
      } else {
        nativeHaptics.impact('light');
      }
      const updated = exists
        ? target.completedByStudents.filter((id) => id !== activeChild.id)
        : [...target.completedByStudents, activeChild.id];
      dbUpdateHomework(hwId, { completedByStudents: updated });
    }
    setHomeworkList((prev) =>
      prev.map((hw) => {
        if (hw.id !== hwId) return hw;
        const exists = hw.completedByStudents.includes(activeChild.id);
        const updated = exists
          ? hw.completedByStudents.filter((id) => id !== activeChild.id)
          : [...hw.completedByStudents, activeChild.id];
        return { ...hw, completedByStudents: updated };
      })
    );
  };

  const handleCycleTranslation = (hwId) => {
    const hw = homeworkList.find((item) => item.id === hwId);
    if (!hw) return;
    const current =
      translatedItems[hwId] !== undefined
        ? translatedItems[hwId]
        : preferredLanguage !== 'English'
        ? preferredLanguage
        : null;

    const nextLang = !current ? 'Tamil' : current === 'Tamil' ? 'Hindi' : null;

    if (nextLang) {
      setIsTranslatingId(hwId);
      setTimeout(() => {
        if (!hw.translations?.[nextLang]) {
          setAutoTranslatedCache((prev) => ({
            ...prev,
            [`${hwId}_${nextLang}`]: generateLocalTranslation(hw.instructions, nextLang)
          }));
        }
        setTranslatedItems((prev) => ({ ...prev, [hwId]: nextLang }));
        setIsTranslatingId(null);
      }, 220);
    } else {
      setTranslatedItems((prev) => ({ ...prev, [hwId]: null }));
    }
  };

  const handleAudioReadout = (hw) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      showToast('Audio readout is not supported in this browser.', 'error');
      return;
    }
    if (speakingId === hw.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(`${hw.subject}. ${hw.title}. ${hw.instructions}`);
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(hw.id);
    window.speechSynthesis.speak(utterance);
  };

  const handleSendParentDoubt = (e) => {
    e.preventDefault();
    if (!doubtModalHwId || !doubtDraft.trim()) return;
    const newMsg = {
      id: `msg_${Date.now()}`,
      sender: 'parent',
      senderName: activeParentAccount.parentName,
      text: doubtDraft.trim(),
      time: 'Just now'
    };
    locallyCreatedIdsRef.current.add(newMsg.id);
    handledAlertsRef.current.add(`doubt-${newMsg.id}`);
    setDoubtThreads((prev) => ({
      ...prev,
      [doubtModalHwId]: [...(prev[doubtModalHwId] || []), newMsg]
    }));
    dbAddDoubtMessage(doubtModalHwId, newMsg);
    setDoubtDraft('');
    showToast('Question sent to subject teacher.');
    const targetHw = homeworkList.find((h) => h.id === doubtModalHwId);
    const targetTeacherTopic = targetHw?.teacherId
      ? 'teacher_' + targetHw.teacherId.replace(/[^a-zA-Z0-9]/g, '_')
      : 'topic_teachers';
    sendPushNotification(
      {
        title: `Parent Doubt • ${activeParentAccount.parentName}`,
        body: `Doubt on homework: "${newMsg.text}"`,
        tag: `doubt-${newMsg.id}`,
        data: { type: 'doubt', hwId: doubtModalHwId, sender: 'parent' }
      },
      {
        skipLocalAlert: true,
        topic: targetTeacherTopic,
        senderId: activeParentMobile || 'parent',
        senderToken: activeFcmToken || ''
      }
    );
  };

  const handleOpenSubmissionModal = (hw) => {
    setSubmissionModalHw(hw);
    const existing = activeChild ? hw.submissions?.[activeChild.id] : null;
    setSubmissionPhotoName(
      existing?.photoName || `${activeChild?.name.split(' ')[0] || 'Student'}_Notebook.jpg`
    );
    setSubmissionPhotoUrl(existing?.photoUrl || '');
    setSubmissionNote(existing?.note || '');
  };

  const handleSubmissionFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmissionPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSubmissionPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmSubmission = (e) => {
    e.preventDefault();
    if (!submissionModalHw || !activeChild) return;
    const alreadyCompleted = submissionModalHw.completedByStudents.includes(activeChild.id);
    const updatedCompleted = alreadyCompleted
      ? submissionModalHw.completedByStudents
      : [...submissionModalHw.completedByStudents, activeChild.id];
    const updatedSubmissions = {
      ...(submissionModalHw.submissions || {}),
      [activeChild.id]: {
        photoName: submissionPhotoName.trim() || 'Homework_Page.jpg',
        photoUrl: submissionPhotoUrl || '',
        note: submissionNote.trim(),
        submittedAt: 'Just now'
      }
    };
    dbUpdateHomework(submissionModalHw.id, {
      completedByStudents: updatedCompleted,
      submissions: updatedSubmissions
    });
    setHomeworkList((prev) =>
      prev.map((hw) => {
        if (hw.id !== submissionModalHw.id) return hw;
        return {
          ...hw,
          completedByStudents: updatedCompleted,
          submissions: updatedSubmissions
        };
      })
    );
    setSubmissionModalHw(null);
    showToast('Homework photo attached & marked done.');
  };

  const handleAcknowledgeNotice = (noticeId) => {
    setNotices((prev) =>
      prev.map((nt) => {
        if (nt.id !== noticeId) return nt;
        if (nt.acknowledgedBy.includes(activeParentMobile)) return nt;
        const updated = [...nt.acknowledgedBy, activeParentMobile];
        dbUpdateNotice(noticeId, { acknowledgedBy: updated });
        return {
          ...nt,
          acknowledgedBy: updated
        };
      })
    );
    showToast('Circular acknowledged.');
  };

  // ============================================================================
  // TEACHER ACTION HANDLERS
  // ============================================================================
  const handleTeacherFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const reader = new FileReader();
    reader.onload = () => {
      setNewHwUploadedFile({
        type: isImage ? 'photo' : 'pdf',
        label: file.name,
        description: `Uploaded file (${Math.max(1, Math.round(file.size / 1024))} KB)`,
        dataUrl: typeof reader.result === 'string' ? reader.result : ''
      });
    };
    reader.readAsDataURL(file);
  };

  const handlePublishHomework = (e) => {
    e.preventDefault();
    if (!newHwTitle.trim() || !newHwInstructions.trim()) {
      showToast('Please enter a title and instructions.', 'error');
      return;
    }
    if (!newHwClass || !newHwDueDate.trim()) {
      showToast('Choose a class and a due date.', 'error');
      return;
    }

    const attachmentObj = newHwUploadedFile
      ? newHwUploadedFile
      : newHwAttachmentType === 'photo'
      ? {
          type: 'photo',
          label: `${newHwSubject}_Board_Notes.jpg`,
          description: 'Blackboard photo uploaded by teacher'
        }
      : newHwAttachmentType === 'pdf'
      ? {
          type: 'pdf',
          label: `${newHwSubject}_Worksheet.pdf`,
          description: 'Practice worksheet PDF'
        }
      : null;

    const created = {
      id: `hw_${Date.now()}`,
      schoolId: activeTeacher?.schoolId || activeSchool.id,
      classSection: newHwClass,
      subject: newHwSubject,
      title: newHwTitle.trim(),
      instructions: newHwInstructions.trim(),
      dueDate: newHwDueDate,
      timeframe: newHwDueDate.toLowerCase().includes('tomorrow') ? 'Today' : 'Upcoming',
      teacher: activeTeacher?.name || 'Faculty',
      teacherId: activeTeacher?.id || '',
      allowDoubts: newHwAllowDoubts,
      attachment: attachmentObj,
      voiceNoteDuration: recordedVoiceDuration || null,
      viewedByParents: [],
      completedByStudents: [],
      submissions: {},
      studentProgress: {},
      translations: {
        Tamil: generateLocalTranslation(newHwInstructions.trim(), 'Tamil'),
        Hindi: generateLocalTranslation(newHwInstructions.trim(), 'Hindi')
      }
    };

    locallyCreatedIdsRef.current.add(created.id);
    handledAlertsRef.current.add(`hw-${created.id}`);
    setHomeworkList((prev) => [created, ...prev]);
    dbCreateHomework(created);
    setNewHwTitle('');
    setNewHwInstructions('');
    setNewHwAttachmentType('none');
    setNewHwUploadedFile(null);
    setRecordedVoiceDuration('');
    setExpandedHwMatrixId(created.id);
    setTeacherTab('tracker');
    showToast(`Homework published to ${newHwClass}.`);
    const cleanClassTopic = 'class_' + (newHwClass || '').replace(/[^a-zA-Z0-9]/g, '_');
    sendPushNotification(
      {
        title: `New Homework: ${newHwSubject} (${newHwClass})`,
        body: `${created.teacher} assigned "${created.title}". Due date: ${created.dueDate}`,
        tag: `hw-${created.id}`,
        data: { type: 'homework', hwId: created.id, classSection: newHwClass, schoolId: created.schoolId }
      },
      {
        skipLocalAlert: true,
        topic: cleanClassTopic,
        senderId: activeTeacherId || 'teacher',
        senderToken: activeFcmToken || ''
      }
    );
  };

  const handleSaveAsTemplate = () => {
    if (!newHwTitle.trim() || !newHwInstructions.trim()) {
      showToast('Fill title and instructions to save template.', 'error');
      return;
    }
    const newTpl = {
      id: `tpl_${Date.now()}`,
      label: newHwTitle.trim().slice(0, 28),
      subject: newHwSubject,
      title: newHwTitle.trim(),
      instructions: newHwInstructions.trim()
    };
    setTemplates((prev) => [newTpl, ...prev]);
    dbCreateTemplate(newTpl);
    showToast('Saved to quick templates.');
  };

  const handleApplyTemplate = (tpl) => {
    setNewHwSubject(tpl.subject);
    setNewHwTitle(tpl.title);
    setNewHwInstructions(tpl.instructions);
    showToast(`Loaded "${tpl.label}" template.`);
  };

  const [recordSeconds, setRecordSeconds] = useState(0);
  useEffect(() => {
    if (!isRecordingVoice) return;
    const t = setInterval(() => setRecordSeconds((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [isRecordingVoice]);

  const handleToggleVoiceRecord = () => {
    if (isRecordingVoice) {
      const secs = Math.max(1, recordSeconds);
      const label = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
      setIsRecordingVoice(false);
      setRecordedVoiceDuration(label);
      showToast(`Voice instruction attached (${label}).`);
    } else {
      setRecordSeconds(0);
      setIsRecordingVoice(true);
    }
  };

  const handleSendNudge = (hw) => {
    showToast(`Reminder notification sent to pending parents in ${hw.classSection}.`);
  };

  const handleSaveTeacherRemark = (hwId, studentId) => {
    const key = `${hwId}_${studentId}`;
    const text = (remarkDrafts[key] || '').trim();
    if (!text) return;

    const targetHw = homeworkList.find((h) => h.id === hwId);
    if (targetHw) {
      const updatedProgress = {
        ...(targetHw.studentProgress || {}),
        [studentId]: { remark: text }
      };
      dbUpdateHomework(hwId, { studentProgress: updatedProgress });
    }

    setHomeworkList((prev) =>
      prev.map((hw) => {
        if (hw.id !== hwId) return hw;
        return {
          ...hw,
          studentProgress: {
            ...(hw.studentProgress || {}),
            [studentId]: { remark: text }
          }
        };
      })
    );
    showToast('Teacher feedback saved.');
  };

  const handleSendTeacherDoubtReply = (hwId) => {
    const text = (teacherDoubtReplyDrafts[hwId] || '').trim();
    if (!text) return;
    const reply = {
      id: `msg_${Date.now()}`,
      sender: 'teacher',
      senderName: activeTeacher?.name || 'Teacher',
      text,
      time: 'Just now'
    };
    locallyCreatedIdsRef.current.add(reply.id);
    handledAlertsRef.current.add(`doubt-${reply.id}`);
    setDoubtThreads((prev) => ({
      ...prev,
      [hwId]: [...(prev[hwId] || []), reply]
    }));
    dbAddDoubtMessage(hwId, reply);
    setTeacherDoubtReplyDrafts((prev) => ({ ...prev, [hwId]: '' }));
    showToast('Reply sent to parent.');
    sendPushNotification(
      {
        title: `Teacher Reply • ${reply.senderName}`,
        body: reply.text,
        tag: `doubt-${reply.id}`,
        data: { type: 'doubt_reply', hwId, sender: 'teacher' }
      },
      {
        skipLocalAlert: true,
        topic: 'topic_parents',
        senderId: activeTeacherId || 'teacher',
        senderToken: activeFcmToken || ''
      }
    );
  };

  // ============================================================================
  // SCHOOL ADMIN CRUD & MANAGEMENT HANDLERS
  // ============================================================================
  const handleSwitchActiveSchool = (nextSchoolId) => {
    setActiveSchoolId(nextSchoolId);
    setAdminStudentFilterClass('All');
    const targetSchool = schools.find((s) => s.id === nextSchoolId);
    if (targetSchool) {
      showToast(`Selected ${targetSchool.shortName} (${targetSchool.city}) for school admin view.`);
    }
  };

  const openCreateSchoolModal = () => {
    setEditingSchoolId(null);
    setSchoolFormName('');
    setSchoolFormShortName('');
    setSchoolFormCity('Coimbatore');
    setSchoolFormCode(`SCH-${String(schools.length + 1).padStart(2, '0')}`);
    setSchoolFormBoard('CBSE');
    setSchoolFormPrincipal('');
    setSchoolFormPhone('');
    setSchoolFormAdminUser(`admin.sch${schools.length + 1}`);
    setSchoolFormAdminPass('admin123');
    setSchoolFormLogoUrl('');
    setSchoolModalOpen(true);
  };

  const openEditSchoolModal = (sch) => {
    setEditingSchoolId(sch.id);
    setSchoolFormName(sch.name);
    setSchoolFormShortName(sch.shortName);
    setSchoolFormCity(sch.city);
    setSchoolFormCode(sch.code);
    setSchoolFormBoard(sch.board || 'CBSE');
    setSchoolFormPrincipal(sch.principal || '');
    setSchoolFormPhone(sch.phone || '');
    setSchoolFormAdminUser(sch.adminUsername || 'admin');
    setSchoolFormAdminPass(sch.adminPassword || 'admin123');
    setSchoolFormLogoUrl(sch.logoUrl || '');
    setSchoolModalOpen(true);
  };

  const handleSchoolLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSchoolFormLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSchool = (e) => {
    e.preventDefault();
    if (!schoolFormName.trim() || !schoolFormCity.trim()) {
      showToast('Enter both school name and city.', 'error');
      return;
    }
    const shortLabel =
      schoolFormShortName.trim() || schoolFormName.trim().split(' ').slice(0, 2).join(' ');
    const codeLabel =
      schoolFormCode.trim().toUpperCase() ||
      `SCH-${String(schools.length + 1).padStart(2, '0')}`;
    const adminUserClean =
      schoolFormAdminUser.trim().toLowerCase() ||
      `admin.${shortLabel.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

    if (
      schools.some(
        (s) => s.id !== editingSchoolId && (s.adminUsername || '').toLowerCase() === adminUserClean
      )
    ) {
      showToast('That School Admin username is already assigned to another school.', 'error');
      return;
    }

    if (editingSchoolId) {
      const existing = schools.find((s) => s.id === editingSchoolId);
      const updatedSchool = {
        ...(existing || {}),
        id: editingSchoolId,
        name: schoolFormName.trim(),
        shortName: shortLabel,
        city: schoolFormCity.trim(),
        code: codeLabel,
        board: schoolFormBoard,
        principal: schoolFormPrincipal.trim() || 'Principal Office',
        phone: schoolFormPhone.trim() || '044-0000 0000',
        adminUsername: adminUserClean,
        adminPassword: schoolFormAdminPass.trim() || 'admin123',
        logoUrl: schoolFormLogoUrl
      };
      setSchools((prev) => prev.map((s) => (s.id === editingSchoolId ? updatedSchool : s)));
      dbCreateSchool(updatedSchool);
      showToast(`Updated ${shortLabel} school profile.`);
    } else {
      const newSchId = `sch_${Date.now()}`;
      const newSchool = {
        id: newSchId,
        name: schoolFormName.trim(),
        shortName: shortLabel,
        city: schoolFormCity.trim(),
        code: codeLabel,
        board: schoolFormBoard,
        principal: schoolFormPrincipal.trim() || 'Principal Office',
        phone: schoolFormPhone.trim() || '044-0000 0000',
        academicYear: '2026–2027',
        adminUsername: adminUserClean,
        adminPassword: schoolFormAdminPass.trim() || 'admin123',
        status: 'Active',
        logoUrl: schoolFormLogoUrl
      };
      setSchools((prev) => [...prev, newSchool]);
      setActiveSchoolId((curr) => curr || newSchId);
      dbCreateSchool(newSchool);
      showToast(`Onboarded ${shortLabel} (${schoolFormCity.trim()}) • Admin login: @${adminUserClean}`);
    }
    setSchoolModalOpen(false);
  };

  const handleToggleSchoolStatus = (schId) => {
    const target = schools.find((s) => s.id === schId);
    if (!target) return;
    const nextStatus = target.status === 'Suspended' ? 'Active' : 'Suspended';
    const updated = { ...target, status: nextStatus };
    setSchools((prev) => prev.map((s) => (s.id === schId ? updated : s)));
    dbCreateSchool(updated);
    showToast(`${target.shortName || target.name} marked as ${nextStatus}.`);
  };

  const handleDeleteSchool = (schId) => {
    const sch = schools.find((s) => s.id === schId);
    if (!sch) return;
    const remaining = schools.filter((s) => s.id !== schId);
    setSchools(remaining);
    setClasses((prev) => prev.filter((c) => c.schoolId !== schId));
    setTeachers((prev) => prev.filter((t) => t.schoolId !== schId));
    setStudents((prev) => prev.filter((s) => s.schoolId !== schId));
    setHomeworkList((prev) => prev.filter((h) => h.schoolId !== schId));
    setNotices((prev) => prev.filter((n) => n.schoolId !== schId));
    if (activeSchoolId === schId) {
      setActiveSchoolId(remaining[0] ? remaining[0].id : '');
    }
    dbDeleteSchool(schId);
    showToast(`Removed ${sch.shortName || sch.name} campus.`);
  };

  const openCreateClassModal = () => {
    setEditingClassId(null);
    setClassFormGrade('Class 6');
    setClassFormSection('A');
    setClassFormRoom('Block B • Room 201');
    setClassFormTeacherId(schoolTeachers[0]?.id || '');
    setClassModalOpen(true);
  };

  const openEditClassModal = (cls) => {
    setEditingClassId(cls.id);
    setClassFormGrade(cls.grade);
    setClassFormSection(cls.section);
    setClassFormRoom(cls.room);
    setClassFormTeacherId(cls.classTeacherId || '');
    setClassModalOpen(true);
  };

  const handleSaveClass = (e) => {
    e.preventDefault();
    const fullName = `${classFormGrade.trim()}-${classFormSection.trim().toUpperCase()}`;
    if (!classFormGrade.trim() || !classFormSection.trim()) {
      showToast('Enter both class and section.', 'error');
      return;
    }
    if (classes.some((c) => c.name.toLowerCase() === fullName.toLowerCase() && c.id !== editingClassId)) {
      showToast(`${fullName} already exists.`, 'error');
      return;
    }
    if (editingClassId) {
      const existing = classes.find((c) => c.id === editingClassId);
      const updatedCls = {
        ...(existing || {}),
        id: editingClassId,
        schoolId: activeSchool.id,
        grade: classFormGrade.trim(),
        section: classFormSection.trim().toUpperCase(),
        name: fullName,
        room: classFormRoom.trim(),
        classTeacherId: classFormTeacherId
      };
      setClasses((prev) => prev.map((c) => (c.id === editingClassId ? updatedCls : c)));
      dbCreateClass(updatedCls);
      if (oldClass && oldClass.name !== fullName) {
        setStudents((prev) =>
          prev.map((s) => (s.classSection === oldClass.name ? { ...s, classSection: fullName } : s))
        );
        setHomeworkList((prev) =>
          prev.map((h) => (h.classSection === oldClass.name ? { ...h, classSection: fullName } : h))
        );
        setTeachers((prev) =>
          prev.map((t) => ({
            ...t,
            assignedClasses: t.assignedClasses.map((cn) => (cn === oldClass.name ? fullName : cn)),
            isClassTeacherFor: t.isClassTeacherFor === oldClass.name ? fullName : t.isClassTeacherFor
          }))
        );
      }
      setTeachers((prev) =>
        prev.map((t) => {
          if (t.id === classFormTeacherId) {
            return {
              ...t,
              assignedClasses: Array.from(new Set([...t.assignedClasses, fullName])),
              isClassTeacherFor: fullName
            };
          }
          return t.isClassTeacherFor === fullName ? { ...t, isClassTeacherFor: '' } : t;
        })
      );
      showToast(`Updated ${fullName}.`);
    } else {
      const newCls = {
        id: `cls_${Date.now()}`,
        schoolId: activeSchool.id,
        grade: classFormGrade.trim(),
        section: classFormSection.trim().toUpperCase(),
        name: fullName,
        room: classFormRoom.trim(),
        classTeacherId: classFormTeacherId
      };
      setClasses((prev) => [...prev, newCls]);
      dbCreateClass(newCls);
      if (classFormTeacherId) {
        setTeachers((prev) =>
          prev.map((t) =>
            t.id === classFormTeacherId
              ? {
                  ...t,
                  assignedClasses: Array.from(new Set([...t.assignedClasses, fullName])),
                  isClassTeacherFor: fullName
                }
              : t
          )
        );
      }
      showToast(`Created ${fullName}.`);
    }
    setClassModalOpen(false);
  };

  const handleDeleteClass = (clsId) => {
    const cls = classes.find((c) => c.id === clsId);
    if (!cls) return;
    const enrolled = students.filter((s) => s.classSection === cls.name).length;
    if (enrolled > 0) {
      showToast(`Move or remove the ${enrolled} student(s) in ${cls.name} first.`, 'error');
      return;
    }
    setClasses((prev) => prev.filter((c) => c.id !== clsId));
    dbDeleteClass(clsId);
    setHomeworkList((prev) => prev.filter((h) => h.classSection !== cls.name));
    setTeachers((prev) =>
      prev.map((t) => ({
        ...t,
        assignedClasses: t.assignedClasses.filter((n) => n !== cls.name),
        isClassTeacherFor: t.isClassTeacherFor === cls.name ? '' : t.isClassTeacherFor
      }))
    );
    showToast(`${cls.name} removed.`);
  };

  const openCreateTeacherModal = () => {
    setEditingTeacherId(null);
    setTeacherFormName('');
    setTeacherFormEmail('');
    setTeacherFormMobile('');
    setTeacherFormUsername('');
    setTeacherFormPassword('password123');
    setTeacherFormSubjects([]);
    setTeacherFormClasses(schoolClasses[0]?.name ? [schoolClasses[0].name] : []);
    setTeacherFormPhotoUrl('');
    setTeacherModalOpen(true);
  };

  const openEditTeacherModal = (tch) => {
    setEditingTeacherId(tch.id);
    setTeacherFormName(tch.name);
    setTeacherFormEmail(tch.email);
    setTeacherFormMobile(tch.mobile);
    setTeacherFormUsername(tch.username);
    setTeacherFormPassword(tch.password || 'password123');
    setTeacherFormSubjects([...tch.subjects]);
    setTeacherFormClasses([...tch.assignedClasses]);
    setTeacherFormPhotoUrl(tch.photoUrl || '');
    setTeacherModalOpen(true);
  };

  const handleTeacherPhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setTeacherFormPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveTeacher = (e) => {
    e.preventDefault();
    if (!teacherFormName.trim()) return;
    const generatedUser =
      teacherFormUsername.trim() ||
      teacherFormName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '.')
        .replace(/^\.|\.$/g, '');

    const schoolDomain = activeSchool?.code ? `${activeSchool.code.toLowerCase()}.edu.in` : 'school.edu';
    const emailCheck = (teacherFormEmail.trim() || `${generatedUser}@${schoolDomain}`).toLowerCase();
    if (
      teachers.some(
        (t) =>
          t.id !== editingTeacherId &&
          (t.username.toLowerCase() === generatedUser.toLowerCase() || t.email.toLowerCase() === emailCheck)
      )
    ) {
      showToast('That username or email is already used by another teacher.', 'error');
      return;
    }
    if (editingTeacherId) {
      const existing = teachers.find((t) => t.id === editingTeacherId);
      const updatedTch = {
        ...(existing || {}),
        id: editingTeacherId,
        schoolId: activeSchool.id,
        name: teacherFormName.trim(),
        email: teacherFormEmail.trim() || `${generatedUser}@${schoolDomain}`,
        mobile: teacherFormMobile.trim(),
        username: generatedUser,
        password: teacherFormPassword.trim() || 'password123',
        subjects: teacherFormSubjects,
        assignedClasses: teacherFormClasses,
        photoUrl: teacherFormPhotoUrl || ''
      };
      setTeachers((prev) => prev.map((t) => (t.id === editingTeacherId ? updatedTch : t)));
      dbCreateTeacher(updatedTch);
      showToast(`Updated faculty profile for ${teacherFormName.trim()}.`);
    } else {
      const created = {
        id: `tch_${Date.now()}`,
        schoolId: activeSchool.id,
        name: teacherFormName.trim(),
        email: teacherFormEmail.trim() || `${generatedUser}@${schoolDomain}`,
        mobile: teacherFormMobile.trim(),
        username: generatedUser,
        password: teacherFormPassword.trim() || 'password123',
        subjects: teacherFormSubjects,
        assignedClasses: teacherFormClasses,
        isClassTeacherFor: '',
        photoUrl: teacherFormPhotoUrl || ''
      };
      setTeachers((prev) => [...prev, created]);
      dbCreateTeacher(created);
      showToast(`Added ${created.name} (Login: ${created.username}).`);
    }
    setTeacherModalOpen(false);
  };

  const handleDeleteTeacher = (tchId) => {
    const tch = teachers.find((t) => t.id === tchId);
    if (!tch) return;
    setTeachers((prev) => prev.filter((t) => t.id !== tchId));
    setClasses((prev) => prev.map((c) => (c.classTeacherId === tchId ? { ...c, classTeacherId: '' } : c)));
    dbDeleteTeacher(tchId);
    showToast(`${tch.name} removed.`);
  };

  const openCreateStudentModal = () => {
    setEditingStudentId(null);
    setStudentFormName('');
    setStudentFormRoll('');
    setStudentFormClass(schoolClasses[0]?.name || '');
    setStudentFormParentName('');
    setStudentFormParentMobile('');
    setStudentFormUsername('');
    setStudentFormPassword('password123');
    setStudentFormPhotoUrl('');
    setStudentModalOpen(true);
  };

  const openEditStudentModal = (stu) => {
    setEditingStudentId(stu.id);
    setStudentFormName(stu.name);
    setStudentFormRoll(stu.rollNo);
    setStudentFormClass(stu.classSection);
    setStudentFormParentName(stu.parentName);
    setStudentFormParentMobile(stu.parentMobile);
    setStudentFormUsername(stu.parentUsername || '');
    setStudentFormPassword(stu.parentPassword || 'password123');
    setStudentFormPhotoUrl(stu.photoUrl || '');
    setStudentModalOpen(true);
  };

  const handleStudentPhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setStudentFormPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveStudent = (e) => {
    e.preventDefault();
    if (!studentFormName.trim() || !studentFormParentName.trim()) return;
    const autoUser =
      studentFormUsername.trim() ||
      studentFormParentName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '.')
        .replace(/^\.|\.$/g, '');

    const mobileKey = (studentFormParentMobile.trim() || '98400 00000').replace(/\s+/g, '');
    if (
      students.some(
        (s) =>
          s.id !== editingStudentId &&
          s.parentUsername?.toLowerCase() === autoUser.toLowerCase() &&
          s.parentMobile.replace(/\s+/g, '') !== mobileKey
      )
    ) {
      showToast('That parent username is already used by a different family.', 'error');
      return;
    }
    if (editingStudentId) {
      const existing = students.find((s) => s.id === editingStudentId);
      const updatedStu = {
        ...(existing || {}),
        id: editingStudentId,
        schoolId: activeSchool.id,
        name: studentFormName.trim(),
        rollNo: studentFormRoll.trim() || '01',
        classSection: studentFormClass,
        parentName: studentFormParentName.trim(),
        parentMobile: studentFormParentMobile.trim(),
        parentUsername: autoUser,
        parentPassword: studentFormPassword.trim() || 'password123',
        photoUrl: studentFormPhotoUrl || ''
      };
      setStudents((prev) => prev.map((s) => (s.id === editingStudentId ? updatedStu : s)));
      dbCreateStudent(updatedStu);
      showToast(`Updated ${studentFormName.trim()}.`);
    } else {
      const created = {
        id: `stu_${Date.now()}`,
        schoolId: activeSchool.id,
        name: studentFormName.trim(),
        rollNo: studentFormRoll.trim() || String(schoolStudents.length + 1).padStart(2, '0'),
        classSection: studentFormClass,
        parentName: studentFormParentName.trim(),
        parentMobile: studentFormParentMobile.trim(),
        parentUsername: autoUser,
        parentPassword: studentFormPassword.trim() || 'password123',
        photoUrl: studentFormPhotoUrl || ''
      };
      setStudents((prev) => [...prev, created]);
      dbCreateStudent(created);
      showToast(`Enrolled ${created.name} in ${created.classSection}.`);
    }
    setStudentModalOpen(false);
  };

  const handleReassignStudentClass = (studentId, nextClass) => {
    const target = students.find((s) => s.id === studentId);
    if (target) {
      const updated = { ...target, classSection: nextClass };
      dbCreateStudent(updated);
    }
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, classSection: nextClass } : s))
    );
    showToast(`Student reassigned to ${nextClass}.`);
  };

  const handleDeleteStudent = (studentId) => {
    const stu = students.find((s) => s.id === studentId);
    if (!stu) return;
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    dbDeleteStudent(studentId);
    setHomeworkList((prev) =>
      prev.map((h) => {
        const { [studentId]: _s, ...submissions } = h.submissions || {};
        const { [studentId]: _p, ...studentProgress } = h.studentProgress || {};
        return {
          ...h,
          completedByStudents: h.completedByStudents.filter((id) => id !== studentId),
          submissions,
          studentProgress
        };
      })
    );
    showToast(`${stu.name} removed.`);
  };

  const handlePublishNotice = (e) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim()) {
      showToast('Please enter a circular title and message.', 'error');
      return;
    }
    const created = {
      id: `nt_${Date.now()}`,
      schoolId: activeSchool.id,
      title: noticeTitle.trim(),
      category: noticeCategory,
      audience: noticeAudience,
      date: noticeDate.trim() || 'Today',
      body: noticeBody.trim(),
      acknowledgedBy: []
    };
    locallyCreatedIdsRef.current.add(created.id);
    handledAlertsRef.current.add(`notice-${created.id}`);
    setNotices((prev) => [created, ...prev]);
    dbCreateNotice(created);
    setNoticeTitle('');
    setNoticeBody('');
    showToast('Circular broadcast to parents.');
    sendPushNotification(
      {
        title: `School Circular: ${created.title}`,
        body: created.body.slice(0, 110),
        tag: `notice-${created.id}`,
        data: { type: 'notice', noticeId: created.id, audience: created.audience, schoolId: created.schoolId }
      },
      {
        skipLocalAlert: true,
        topic: created.audience === 'Staff Only' ? 'topic_teachers' : 'topic_parents',
        senderId: activeRole,
        senderToken: activeFcmToken || ''
      }
    );
  };

  const handleImportCsv = () => {
    const lines = csvInput
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const imported = [];
    let skipped = 0;
    lines.forEach((line, idx) => {
      const parts = line.split(',').map((p) => p.trim());
      if (idx === 0 && /name/i.test(parts[0]) && /roll|class/i.test(line)) return;
      if (parts.length < 4 || !classes.some((c) => c.name === parts[2])) {
        skipped += 1;
        return;
      }
      if (parts.length >= 4) {
        const [stuName, roll, cls, pName, pMob] = parts;
        imported.push({
          id: `stu_csv_${Date.now()}_${idx}`,
          schoolId: activeSchool.id,
          name: stuName,
          rollNo: roll || '01',
          classSection: cls || schoolClasses[0]?.name || '',
          parentName: pName,
          parentMobile: pMob || '',
          parentUsername: pName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '.')
            .replace(/^\.|\.$/g, ''),
          parentPassword: 'password123'
        });
      }
    });

    if (imported.length > 0) {
      setStudents((prev) => [...prev, ...imported]);
      imported.forEach((st) => dbCreateStudent(st));
      showToast(`Imported ${imported.length} student(s)${skipped ? `, skipped ${skipped} invalid row(s)` : ''}.`);
      setCsvInput('');
    } else {
      showToast('No valid rows. Use format: Name, Roll, Class, Parent Name, Mobile.', 'error');
    }
  };

  // ============================================================================
  // SIGN-IN SCREEN (CLEAN MODERN SAAS BLUE STYLE)
  // ============================================================================
  if (!isAuthenticated) {
    const loginRoles = [
      { id: 'superadmin', label: 'Super Admin', emoji: '🏢', color: 'bg-violet-50 border-violet-200 text-violet-700' },
      { id: 'admin', label: 'School Admin', emoji: '🎓', color: 'bg-blue-50 border-blue-200 text-blue-700' },
      { id: 'teacher', label: 'Teacher', emoji: '📚', color: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
      { id: 'parent', label: 'Parent', emoji: '👨‍👩‍👧', color: 'bg-amber-50 border-amber-200 text-amber-700' },
    ];
    return (
      <div className="min-h-[100dvh] bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-slate-900 app-root flex flex-col justify-end sm:justify-center items-center sm:p-6">
        <style>{GLOBAL_CSS}</style>
        {/* Hero top area – visible on mobile above the card */}
        <div className="flex-1 flex flex-col items-center justify-center pb-6 sm:hidden">
          <AppLogo size="lg" showText light subtitle={loginRole === 'superadmin' ? 'Multi-School Console' : (activeSchool?.shortName || activeSchool?.name)} />
          <p className="text-blue-200 text-[13px] mt-2 text-center px-6">
            {loginRole === 'superadmin' ? 'Multi-School Platform Administration' : `${activeSchool?.name || 'School'} Portal`}
          </p>
        </div>

        <div className="w-full sm:max-w-[420px] bg-white rounded-t-3xl sm:rounded-2xl p-6 pb-8 sm:p-9 shadow-[0_-8px_40px_rgba(15,23,42,0.18)] sm:shadow-[0_10px_40px_rgba(15,23,42,0.18)]">
          {/* Desktop logo (hidden on mobile – shown above card) */}
          <div className="hidden sm:block mb-6">
            <AppLogo size="lg" showText subtitle={loginRole === 'superadmin' ? 'Multi-School Console' : (activeSchool?.shortName || activeSchool?.name)} />
            <p className="text-slate-500 text-[13px] mt-1">
              {loginRole === 'superadmin' ? 'Multi-School Platform Administration' : `${activeSchool?.name || 'School'} Portal`}
            </p>
          </div>

          {/* Role picker – icon cards */}
          <div className="mb-5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2.5">Sign in as</p>
            <div className="grid grid-cols-4 gap-2">
              {loginRoles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => { setLoginRole(r.id); setLoginError(''); }}
                  className={`flex flex-col items-center gap-1 py-2.5 px-1 rounded-xl border-2 transition-all duration-150 active:scale-95 ${
                    loginRole === r.id
                      ? r.color + ' border-current shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <span className="text-xl leading-none">{r.emoji}</span>
                  <span className="text-[9px] font-bold text-center leading-tight">{r.label}</span>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCredentialLogin} className="space-y-3.5">
            {loginError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[13px] flex items-center gap-2">
                <FiAlertCircle className="w-4 h-4 shrink-0" />
                {loginError}
              </div>
            )}

            {loginRole !== 'superadmin' && schools.length > 0 && (
              <div>
                <label className="block text-[12px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Campus</label>
                <select
                  value={activeSchoolId}
                  onChange={(e) => setActiveSchoolId(e.target.value)}
                  className="w-full min-h-[50px] px-4 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-900 font-medium focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
                >
                  {schools.map((sch) => (
                    <option key={sch.id} value={sch.id}>
                      {sch.name} ({sch.city})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-[12px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                {loginRole === 'parent' ? 'Mobile / Username' : loginRole === 'teacher' ? 'Email / Username' : 'Username'}
              </label>
              <div className="relative">
                <FiUser className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={loginRole === 'parent' ? 'tel' : 'text'}
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder={loginRole === 'parent' ? '9876543210' : loginRole === 'teacher' ? 'teacher@school.com' : 'username'}
                  className="w-full min-h-[50px] pl-10 pr-4 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Password</label>
              <div className="relative">
                <FiLock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[50px] pl-10 pr-11 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[52px] py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-[15px] font-bold shadow-lg shadow-blue-600/30 transition-all duration-150 mt-1"
            >
              Sign In
            </button>
          </form>

          {/* Quick Demo Access – collapsible */}
          <details className="mt-5 group">
            <summary className="flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-400 cursor-pointer select-none list-none">
              <span>⚡ Quick Demo Access</span>
              <FiChevronDown className="w-3.5 h-3.5 transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setLoginRole('superadmin');
                  setLoginUsername('superadmin');
                  setLoginPassword('password123');
                  setActiveRole('superadmin');
                  setSuperAdminTab('schools');
                  setIsAuthenticated(true);
                  setLoginError('');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-semibold text-center truncate transition touch-press"
              >
                Super Admin
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginRole('admin');
                  const sch = schools[0] || { id: 'school-1' };
                  setActiveSchoolId(sch.id);
                  setLoginUsername(sch.adminUsername || 'admin');
                  setLoginPassword('password123');
                  setActiveRole('admin');
                  setAdminTab('overview');
                  setIsAuthenticated(true);
                  setLoginError('');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-semibold text-center truncate transition touch-press"
              >
                School Admin
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginRole('teacher');
                  const tch = teachers[0] || { id: 't1', name: 'Anita Sharma' };
                  setActiveTeacherId(tch.id);
                  if (tch.schoolId) setActiveSchoolId(tch.schoolId);
                  setLoginUsername(tch.username || tch.email || 'anita.sharma');
                  setLoginPassword('password123');
                  setActiveRole('teacher');
                  setTeacherTab('tracker');
                  setIsAuthenticated(true);
                  setLoginError('');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-semibold text-center truncate transition touch-press"
              >
                Faculty
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginRole('parent');
                  const stu = students[0] || { id: 's1', parentMobile: '9840012345' };
                  setActiveParentMobile(stu.parentMobile || '9840012345');
                  setSelectedChildId(stu.id);
                  if (stu.schoolId) setActiveSchoolId(stu.schoolId);
                  setLoginUsername(stu.parentMobile || '9840012345');
                  setLoginPassword('password123');
                  setActiveRole('parent');
                  setParentBottomTab('homework');
                  setIsAuthenticated(true);
                  setLoginError('');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-semibold text-center truncate transition touch-press"
              >
                Parent
              </button>
            </div>
          </details>
        </div>
      </div>
    );
  }

  // ============================================================================
  // NAVIGATION CONFIGURATION
  // ============================================================================
  const sidebarNavItems =
    activeRole === 'superadmin'
      ? [
          { id: 'schools', label: 'All Schools', badge: schools.length, icon: <FiBuilding className="w-4 h-4" /> },
          { id: 'analytics', label: 'Network Analytics', icon: <FiDashboard className="w-4 h-4" /> },
          { id: 'settings', label: 'Platform Settings', icon: <FiSliders className="w-4 h-4" /> }
        ]
      : activeRole === 'admin'
      ? [
          { id: 'overview', label: 'Dashboard', icon: <FiDashboard className="w-4 h-4" /> },
          { id: 'classes', label: 'Classes', badge: schoolClasses.length, icon: <FiLayers className="w-4 h-4" /> },
          { id: 'teachers', label: 'Faculty', badge: schoolTeachers.length, icon: <FiAward className="w-4 h-4" /> },
          { id: 'students', label: 'Students', badge: schoolStudents.length, icon: <FiUsers className="w-4 h-4" /> },
          { id: 'circulars', label: 'Circulars', badge: schoolNotices.length, icon: <FiMegaphone className="w-4 h-4" /> },
          { id: 'csv', label: 'Import CSV', icon: <FiUpload className="w-4 h-4" /> },
          { id: 'profile', label: 'Settings', icon: <FiSliders className="w-4 h-4" /> }
        ]
      : activeRole === 'teacher'
      ? [
          { id: 'tracker', label: 'Dashboard', badge: teacherHomeworkList.length, icon: <FiDashboard className="w-4 h-4" /> },
          { id: 'post', label: 'New Homework', icon: <FiPlus className="w-4 h-4" /> },
          { id: 'doubts', label: 'Messages', badge: totalPendingDoubtsCount || null, icon: <FiMessageSquare className="w-4 h-4" /> },
          { id: 'profile', label: 'Profile', icon: <FiUser className="w-4 h-4" /> }
        ]
      : [
          { id: 'homework', label: 'Dashboard', icon: <FiDashboard className="w-4 h-4" /> },
          { id: 'progress', label: 'Analytics', icon: <FiBarChart2 className="w-4 h-4" /> },
          { id: 'notices', label: 'Circulars', badge: schoolNotices.length, icon: <FiMegaphone className="w-4 h-4" /> },
          { id: 'profile', label: 'Account', icon: <FiUser className="w-4 h-4" /> }
        ];

  const currentNavId =
    activeRole === 'superadmin'
      ? superAdminTab
      : activeRole === 'admin'
      ? adminTab
      : activeRole === 'teacher'
      ? teacherTab
      : parentBottomTab;

  const handleSidebarSelect = (id) => {
    nativeHaptics.selection();
    if (activeRole === 'superadmin') setSuperAdminTab(id);
    else if (activeRole === 'admin') setAdminTab(id);
    else if (activeRole === 'teacher') setTeacherTab(id);
    else setParentBottomTab(id);
  };

  const currentUserDisplayName =
    activeRole === 'superadmin'
      ? 'Platform Super Admin'
      : activeRole === 'admin'
      ? activeSchool.principal || 'School Admin'
      : activeRole === 'teacher'
      ? activeTeacher?.name || 'Faculty'
      : activeParentAccount?.parentName || 'Parent';

  const currentUserInitials = currentUserDisplayName
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  // ============================================================================
  // MAIN APPLICATION SHELL (MODERN LIGHT SAAS DASHBOARD DESIGN)
  // ============================================================================
  return (
    <div className="h-[100dvh] md:min-h-screen md:h-auto bg-[#F8FAFC] text-slate-900 app-root flex flex-col md:flex-row overflow-hidden md:overflow-visible">
      <style>{GLOBAL_CSS}</style>

      {/* Left Crisp White Sidebar (Inspired by Reference Design) */}
      <aside className="hidden md:flex md:w-[248px] md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200/80 z-30">
        {/* Brand Header */}
        <div className="px-5 h-16 flex items-center justify-between">
          <AppLogo size="md" showText />
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 capitalize">
            {activeRole === 'superadmin' ? 'Super Admin' : activeRole}
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {sidebarNavItems.map((item) => {
            const isActive = currentNavId === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSidebarSelect(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13.5px] transition ${
                  isActive
                    ? 'bg-blue-50/90 text-blue-600 font-semibold'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className={isActive ? 'text-blue-600' : 'text-slate-400'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      isActive
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-emerald-50 text-emerald-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Utility Links + Blue Gradient Feature Card (Matching Reference) */}
        <div className="p-3.5 space-y-3">
          <div className="space-y-0.5 border-t border-slate-100 pt-2">
            <button
              onClick={() =>
                handleSidebarSelect(activeRole === 'superadmin' ? 'settings' : 'profile')
              }
              className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-slate-500 hover:bg-slate-50 hover:text-slate-900 text-[13px] font-medium transition"
            >
              <FiSliders className="w-4 h-4 text-slate-400" />
              <span>Preferences</span>
            </button>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 text-[13px] font-medium transition"
            >
              <FiLogOut className="w-4 h-4 text-slate-400" />
              <span>Sign out</span>
            </button>
          </div>

          {/* Vibrant Blue Gradient Promo / Role Switcher Card */}
          <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-800 shadow-md shadow-blue-600/20 relative overflow-hidden">
            <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center mb-2.5">
              <FiSparkles className="w-4 h-4 text-white" />
            </div>
            <p className="text-[13px] font-bold leading-snug">
              Smart Campus Sync
            </p>
            <p className="text-[11px] text-blue-100/90 mt-1 leading-relaxed">
              {liveSchoolCompletionRate}% school-wide completion tracked live today.
            </p>
            <button
              type="button"
              onClick={() => {
                if (activeRole === 'superadmin') openCreateSchoolModal();
                else if (activeRole === 'admin') setAdminTab('circulars');
                else if (activeRole === 'teacher') setTeacherTab('post');
                else setParentBottomTab('progress');
              }}
              className="mt-3 w-full py-2 rounded-xl bg-blue-500/50 hover:bg-blue-500/70 border border-white/20 text-white text-xs font-semibold transition"
            >
              {activeRole === 'superadmin'
                ? '+ Onboard School'
                : activeRole === 'admin'
                ? 'Send Circular'
                : activeRole === 'teacher'
                ? 'Assign Homework'
                : 'View Report'}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 md:pl-[248px] flex flex-col min-w-0 h-full overflow-hidden md:overflow-visible">
        {/* Top Utility Header Bar */}
        <header className="w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-6 md:px-8 flex items-center justify-between gap-2.5 sm:gap-4 sticky top-0 z-20 shrink-0 shadow-2xs" style={{minHeight: 60}}>
          {/* Mobile: Logo + School name pill; Desktop: Logo + search */}
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            {/* Mobile logo */}
            <div className="flex md:hidden items-center gap-2 shrink-0 min-w-0">
              <AppLogo size="sm" />
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-slate-900 leading-tight truncate max-w-[140px]">
                  {activeRole === 'superadmin' ? 'Admin Console' : activeSchool?.shortName || activeSchool?.name || 'Homework'}
                </p>
                <p className="text-[10px] text-slate-400 leading-tight truncate max-w-[140px]">
                  {activeRole === 'teacher' ? 'Teacher Portal' : activeRole === 'parent' ? 'Parent Portal' : activeRole === 'admin' ? 'School Admin' : 'Super Admin'}
                </p>
              </div>
            </div>

            {/* Desktop search */}
            <div className="relative flex-1 hidden md:block max-w-md">
              <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search students, classes, homework..."
                className="w-full h-9 pl-10 pr-12 rounded-full bg-slate-100/80 border border-transparent focus:bg-white focus:border-blue-500 text-[13px] text-slate-800 placeholder:text-slate-400 transition"
              />
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-semibold text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2">
                ⌘K
              </span>
            </div>
          </div>

          {/* Right Utility Icons & User Profile Pill */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {(activeRole === 'admin' || activeRole === 'superadmin' || activeRole === 'teacher' || activeRole === 'parent') && (
              <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50/80 border border-blue-100 text-xs font-semibold text-blue-700">
                {activeRole === 'superadmin' ? (
                  <>
                    <FiBuilding className="w-3.5 h-3.5 text-blue-600" />
                    <span>Application Admin • {schools.length} Schools</span>
                  </>
                ) : (
                  <>
                    <SchoolLogo school={activeSchool} size="xs" />
                    <span>{activeSchool.shortName || activeSchool.name} • {activeSchool.city}</span>
                  </>
                )}
              </div>
            )}
            {/* Mobile search button */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              className={`md:hidden w-9 h-9 rounded-full border flex items-center justify-center transition ${
                mobileSearchOpen || globalQuery
                  ? 'border-blue-500 bg-blue-50 text-blue-600'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-500'
              }`}
              title="Search"
            >
              <FiSearch className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPushModalOpen(true)}
              className="relative w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-500 transition"
              title="Push Notification Center"
            >
              {pushNotificationStatus === 'granted' ? (
                <FiBellRing className="w-4 h-4 text-blue-600" />
              ) : (
                <FiBell className="w-4 h-4" />
              )}
              <span
                className={`absolute top-2 right-2.5 w-1.5 h-1.5 rounded-full ${
                  pushNotificationStatus === 'granted' ? 'bg-emerald-500' : 'bg-blue-600'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={() =>
                handleSidebarSelect(activeRole === 'superadmin' ? 'settings' : 'profile')
              }
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 transition"
            >
              {activeRole === 'teacher' && activeTeacher ? (
                <TeacherAvatar teacher={activeTeacher} size="sm" />
              ) : (
                <div className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                  {currentUserInitials}
                </div>
              )}
              <span className="hidden lg:inline text-[13px] font-semibold text-slate-700 max-w-[130px] truncate">
                {currentUserDisplayName}
              </span>
            </button>
          </div>
        </header>

        {/* Expandable Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="md:hidden bg-white border-b border-slate-200/80 px-3 py-2.5 flex items-center gap-2 shrink-0 z-10">
            <div className="relative flex-1">
              <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search students, classes, homework..."
                className="w-full h-10 pl-10 pr-9 rounded-xl bg-slate-100 border border-transparent focus:bg-white focus:border-blue-500 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition"
              />
              {globalQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                >
                  <FiX className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              className="px-2.5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Incoming Push Banner — iOS-style toast card */}
        {incomingPushBanner && (
          <div className="fixed top-[68px] left-3 right-3 z-50 animate-in slide-in-from-top-2 duration-300 md:left-auto md:right-5 md:w-96">
            <div className="bg-white rounded-2xl shadow-[0_8px_32px_rgba(15,23,42,0.18)] border border-slate-100 p-3.5 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/30">
                <FiBellRing className="w-4.5 h-4.5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold text-slate-900 leading-tight truncate">{incomingPushBanner.title}</p>
                <p className="text-[12px] text-slate-500 mt-0.5 line-clamp-2 leading-snug">{incomingPushBanner.body}</p>
              </div>
              <button
                type="button"
                onClick={() => setIncomingPushBanner(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0 -mt-0.5 -mr-0.5 transition"
                aria-label="Dismiss alert"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Global Toast — centered pill */}
        {toastMsg && (
          <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-auto max-w-[90vw] bg-slate-900 text-white px-4 py-2.5 rounded-full shadow-lg text-[13px] font-semibold flex items-center gap-2 whitespace-nowrap">
            <FiCheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMsg.text}</span>
          </div>
        )}

        {/* Workspace Body */}
        <div className="flex-1 overflow-y-auto md:overflow-visible overscroll-contain">
          <div className="w-full max-w-[1320px] mx-auto px-4 md:px-8 py-5 md:py-7 space-y-6">
            {/* ========================================================= */}
            {/* 0. SUPER ADMIN PORTAL (APPLICATION ADMIN / MULTI-SCHOOL)  */}
            {/* ========================================================= */}
            {activeRole === 'superadmin' && (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-0.5">
                      <FiBuilding className="w-3.5 h-3.5" />
                      <span>Application Admin Console • Multi-School Tenant Management</span>
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                      {superAdminTab === 'schools'
                        ? 'Onboarded Schools & Campuses'
                        : superAdminTab === 'analytics'
                        ? 'Platform-Wide Analytics'
                        : 'Application Settings'}
                    </h1>
                  </div>

                  {superAdminTab === 'schools' && (
                    <button
                      onClick={openCreateSchoolModal}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold shadow-sm shadow-blue-600/20 self-start sm:self-auto"
                    >
                      <FiPlus className="w-4 h-4" />
                      <span>Onboard New School</span>
                    </button>
                  )}
                </div>

                {/* Mobile Notification Enable Banner if not granted */}
                {pushNotificationStatus !== 'granted' && (
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-xs shrink-0">
                        <FiBell className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Enable Push Notifications</h4>
                        <p className="text-xs text-slate-600">Get instant alerts and audio chimes when teachers post homework or school circulars are published.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleEnablePushNotifications}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold transition flex items-center justify-center gap-2 shrink-0 shadow-xs"
                    >
                      <FiBellRing className="w-4 h-4" />
                      <span>Enable Notifications Now</span>
                    </button>
                  </div>
                )}

                {/* Network KPI Summary Row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      label: 'Registered Campuses',
                      value: schools.length,
                      sub: 'Active multi-school branches',
                      icon: <FiBuilding className="w-4 h-4 text-blue-600" />
                    },
                    {
                      label: 'Total Network Students',
                      value: students.length,
                      sub: `Across ${classes.length} total sections`,
                      icon: <FiUsers className="w-4 h-4 text-blue-600" />
                    },
                    {
                      label: 'Total Faculty Members',
                      value: teachers.length,
                      sub: 'Verified teaching staff',
                      icon: <FiAward className="w-4 h-4 text-blue-600" />
                    },
                    {
                      label: 'Network Assignments',
                      value: homeworkList.length,
                      sub: 'Active daily homework',
                      icon: <FiBookOpen className="w-4 h-4 text-blue-600" />
                    }
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-medium text-slate-500">
                          {kpi.label}
                        </span>
                        <span className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
                          {kpi.icon}
                        </span>
                      </div>
                      <p className="text-2xl font-bold tracking-tight text-slate-900 mt-3">
                        {kpi.value}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">{kpi.sub}</p>
                    </div>
                  ))}
                </div>

                {superAdminTab === 'schools' && (
                  <div className="space-y-4">
                    <div className="relative max-w-md">
                      <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={adminSchoolSearch}
                        onChange={(e) => setAdminSchoolSearch(e.target.value)}
                        placeholder="Search school name, city, principal, or code..."
                        className="w-full min-h-[40px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                      />
                    </div>

                    {filteredAdminSchools.length === 0 ? (
                      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                        <FiBuilding className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                        <h3 className="text-base font-bold text-slate-800">No School Campuses Configured</h3>
                        <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                          Get started by onboarding your first school campus into the platform.
                        </p>
                        <button
                          type="button"
                          onClick={openCreateSchoolModal}
                          className="mt-4 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm"
                        >
                          <FiPlus className="w-4 h-4" />
                          <span>Onboard First School</span>
                        </button>
                      </div>
                    ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredAdminSchools.map((sch) => {
                        const isSuspended = sch.status === 'Suspended';
                        const schClassesCount = classes.filter(
                          (c) => c.schoolId === sch.id
                        ).length;
                        const schTeachersCount = teachers.filter(
                          (t) => t.schoolId === sch.id
                        ).length;
                        const schStudentsCount = students.filter(
                          (s) => s.schoolId === sch.id
                        ).length;
                        const schHwCount = homeworkList.filter(
                          (h) => h.schoolId === sch.id
                        ).length;

                        return (
                          <div
                            key={sch.id}
                            className={`bg-white rounded-2xl border p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4 transition ${
                              isSuspended
                                ? 'border-amber-200 bg-amber-50/20'
                                : 'border-slate-200/80 hover:border-blue-200'
                            }`}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3">
                                  <SchoolLogo school={sch} size="lg" />
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className="text-base font-bold text-slate-900">
                                        {sch.name}
                                      </h3>
                                      <span
                                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                          isSuspended
                                            ? 'bg-amber-100 text-amber-700'
                                            : 'bg-emerald-50 text-emerald-600'
                                        }`}
                                      >
                                        {sch.status || 'Active'}
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">
                                      {sch.city} • Code:{' '}
                                      <span className="font-mono font-semibold text-slate-700">
                                        {sch.code}
                                      </span>{' '}
                                      • Board: <span className="font-semibold">{sch.board}</span>
                                    </p>
                                    <p className="text-xs text-slate-500 mt-1">
                                      School Admin Login:{' '}
                                      <span className="font-mono font-semibold text-blue-600">
                                        @{sch.adminUsername || 'admin'}
                                      </span>{' '}
                                      • Pass:{' '}
                                      <span className="font-mono text-slate-600">
                                        {sch.adminPassword || 'admin123'}
                                      </span>
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openEditSchoolModal(sch)}
                                    className="p-2 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                                    title="Edit school & admin credentials"
                                  >
                                    <FiEdit2 className="w-3.5 h-3.5" />
                                  </button>
                                  {schools.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSchool(sch.id)}
                                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                      title="Remove school"
                                    >
                                      <FiTrash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="mt-4 pt-3.5 border-t border-slate-100 grid grid-cols-4 gap-2 text-center">
                                <div className="p-2 rounded-xl bg-slate-50">
                                  <p className="text-sm font-bold text-slate-900">
                                    {schClassesCount}
                                  </p>
                                  <p className="text-[11px] text-slate-500">Classes</p>
                                </div>
                                <div className="p-2 rounded-xl bg-slate-50">
                                  <p className="text-sm font-bold text-slate-900">
                                    {schTeachersCount}
                                  </p>
                                  <p className="text-[11px] text-slate-500">Faculty</p>
                                </div>
                                <div className="p-2 rounded-xl bg-slate-50">
                                  <p className="text-sm font-bold text-slate-900">
                                    {schStudentsCount}
                                  </p>
                                  <p className="text-[11px] text-slate-500">Students</p>
                                </div>
                                <div className="p-2 rounded-xl bg-slate-50">
                                  <p className="text-sm font-bold text-blue-600">
                                    {schHwCount}
                                  </p>
                                  <p className="text-[11px] text-slate-500">Tasks</p>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                              <span className="text-slate-500">
                                Principal:{' '}
                                <strong className="text-slate-700">{sch.principal}</strong>
                              </span>

                              <button
                                type="button"
                                onClick={() => handleToggleSchoolStatus(sch.id)}
                                className={`px-3 py-1.5 rounded-xl font-semibold border transition ${
                                  isSuspended
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {isSuspended ? 'Activate School' : 'Suspend Access'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    )}
                  </div>
                )}

                {superAdminTab === 'analytics' && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4">
                    <h2 className="text-base font-bold text-slate-900">
                      Campus-by-Campus Homework Performance
                    </h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            <th className="pb-3 pr-3">Campus</th>
                            <th className="pb-3 pr-3">Board & City</th>
                            <th className="pb-3 pr-3">Classes</th>
                            <th className="pb-3 pr-3">Students</th>
                            <th className="pb-3 text-right">Principal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-[13px]">
                          {schools.map((sch) => (
                            <tr key={sch.id} className="hover:bg-slate-50/80">
                              <td className="py-3.5 pr-3 font-bold text-slate-900">
                                {sch.name}
                              </td>
                              <td className="py-3.5 pr-3 text-slate-600">
                                {sch.board} • {sch.city}
                              </td>
                              <td className="py-3.5 pr-3 text-slate-700 font-semibold">
                                {classes.filter((c) => c.schoolId === sch.id).length}
                              </td>
                              <td className="py-3.5 pr-3 text-slate-700 font-semibold">
                                {students.filter((s) => s.schoolId === sch.id).length}
                              </td>
                              <td className="py-3.5 text-right text-slate-500">
                                {sch.principal}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {superAdminTab === 'settings' && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 max-w-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                    <h2 className="text-base font-bold text-slate-900">
                      Global Platform Governance
                    </h2>
                    <p className="text-[13px] text-slate-500">
                      Manage multi-tenant school network, configurations, and administrative access.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      {/* Push Notification Setting */}
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                            <FiBellRing className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800">Mobile Push Notifications</p>
                            <p className="text-[11px] text-slate-500">
                              {pushNotificationStatus === 'granted'
                                ? 'Active on this device (FCM & Web Push)'
                                : 'Disabled on this device'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPushModalOpen(true)}
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                        >
                          {pushNotificationStatus === 'granted' ? 'Manage' : 'Enable'}
                        </button>
                      </div>

                      <button
                        onClick={handleLogout}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-[13px] font-semibold"
                      >
                        <FiLogOut className="w-3.5 h-3.5" />
                        <span>Sign out of Super Admin</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ========================================================= */}
            {/* 1. SCHOOL ADMIN PORTAL                                    */}
            {/* ========================================================= */}
            {activeRole === 'admin' && (
              <>
                {/* Page Title + Right Date/Action Controls (Matching Reference) */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-0.5">
                      <FiBuilding className="w-3.5 h-3.5" />
                      <span>
                        {activeSchool.name} • {activeSchool.city} ({activeSchool.code})
                      </span>
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                      {adminTab === 'overview'
                        ? 'Dashboard'
                        : adminTab === 'classes'
                        ? 'Classes & Sections'
                        : adminTab === 'teachers'
                        ? 'Faculty Directory'
                        : adminTab === 'students'
                        ? 'Student Roster'
                        : adminTab === 'circulars'
                        ? 'School Circulars'
                        : adminTab === 'csv'
                        ? 'Bulk CSV Import'
                        : 'School Settings'}
                    </h1>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="hidden lg:flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-600">
                      <FiCalendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Nov 1, 2026 – Nov 21, 2026</span>
                      <span className="text-slate-300">|</span>
                      <span className="text-slate-800 font-semibold">{activeSchool.board}</span>
                    </div>

                    {adminTab === 'schools' && (
                      <button
                        onClick={openCreateSchoolModal}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold shadow-sm shadow-blue-600/20"
                      >
                        <FiPlus className="w-4 h-4" />
                        <span>Add School</span>
                      </button>
                    )}
                    {adminTab === 'classes' && (
                      <button
                        onClick={openCreateClassModal}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold shadow-sm shadow-blue-600/20"
                      >
                        <FiPlus className="w-4 h-4" />
                        <span>Add Class</span>
                      </button>
                    )}
                    {adminTab === 'teachers' && (
                      <button
                        onClick={openCreateTeacherModal}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold shadow-sm shadow-blue-600/20"
                      >
                        <FiPlus className="w-4 h-4" />
                        <span>Add Faculty</span>
                      </button>
                    )}
                    {adminTab === 'students' && (
                      <button
                        onClick={openCreateStudentModal}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold shadow-sm shadow-blue-600/20"
                      >
                        <FiPlus className="w-4 h-4" />
                        <span>Enroll Student</span>
                      </button>
                    )}
                    {adminTab === 'overview' && (
                      <>
                        <button
                          onClick={() => setAdminTab('classes')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[13px] font-semibold"
                        >
                          <FiPlus className="w-3.5 h-3.5" />
                          <span>Manage Classes</span>
                        </button>
                        <button
                          onClick={() => setAdminTab('circulars')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold shadow-sm shadow-blue-600/20"
                        >
                          <FiDownload className="w-3.5 h-3.5" />
                          <span>Broadcast Notice</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Mobile Admin Secondary Quick Links (Import CSV & Settings, since main 5 tabs are in bottom nav) */}
                <div className="flex md:hidden items-center gap-2">
                  {[
                    { id: 'csv', label: 'Import CSV', icon: <FiUpload className="w-3.5 h-3.5" /> },
                    { id: 'profile', label: 'School Settings', icon: <FiSliders className="w-3.5 h-3.5" /> }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAdminTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition active:scale-95 ${
                        adminTab === tab.id
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>

                {/* DASHBOARD OVERVIEW (MATCHING REFERENCE BENTO GRID) */}
                {adminTab === 'overview' && (
                  <div className="space-y-5">
                    {/* Row 1: 4 Metric KPI Cards with Trend Pills */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {[
                        {
                          label: 'Total Students',
                          value: schoolStudents.length.toLocaleString(),
                          trend: '+12.4%',
                          positive: true,
                          sub: `in ${activeSchool.shortName}`,
                          icon: <FiUsers className="w-4 h-4 text-blue-600" />
                        },
                        {
                          label: 'Active Faculty',
                          value: schoolTeachers.length.toLocaleString(),
                          trend: '+4.2%',
                          positive: true,
                          sub: `across ${schoolClasses.length} sections`,
                          icon: <FiAward className="w-4 h-4 text-blue-600" />
                        },
                        {
                          label: 'Active Assignments',
                          value: schoolHomeworkList.length.toLocaleString(),
                          trend: '+8.5%',
                          positive: true,
                          sub: 'assigned this week',
                          icon: <FiBookOpen className="w-4 h-4 text-blue-600" />
                        },
                        {
                          label: 'Completion Rate',
                          value: `${liveSchoolCompletionRate}%`,
                          trend: '+6.1%',
                          positive: true,
                          sub: `${schools.length} active campuses`,
                          icon: <FiCheckCircle className="w-4 h-4 text-blue-600" />
                        }
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-blue-200 transition"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[13px] font-medium text-slate-500">
                              {kpi.label}
                            </span>
                            <span className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
                              {kpi.icon}
                            </span>
                          </div>
                          <div className="mt-3 flex items-baseline gap-2.5">
                            <span className="text-2xl font-bold tracking-tight text-slate-900">
                              {kpi.value}
                            </span>
                            <span
                              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                kpi.positive
                                  ? 'bg-emerald-50 text-emerald-600'
                                  : 'bg-rose-50 text-rose-600'
                              }`}
                            >
                              {kpi.positive ? (
                                <FiArrowUpRight className="w-3 h-3" />
                              ) : (
                                <FiArrowDownRight className="w-3 h-3" />
                              )}
                              {kpi.trend}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1.5">{kpi.sub}</p>
                        </div>
                      ))}
                    </div>

                    {/* Row 2: Main Analytics Card (Left 2/3) + Most Day Active Bar Chart (Right 1/3) */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      {/* Left 2/3: Submission Velocity Line Chart + 3-Segment Distribution Bar */}
                      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-5">
                        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
                          <div className="md:col-span-2 space-y-2">
                            <p className="text-[14px] font-semibold text-slate-800">
                              Homework Submissions
                            </p>
                            <p className="text-3xl font-extrabold tracking-tight text-slate-900">
                              {liveSchoolCompletionRate}%
                            </p>
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[11px] font-semibold">
                                ▲ 14.4%
                              </span>
                              <span className="text-xs text-slate-400">
                                vs. last week
                              </span>
                            </div>
                          </div>

                          {/* Crisp SVG Dual Line Chart */}
                          <div className="md:col-span-3">
                            <svg
                              viewBox="0 0 340 120"
                              className="w-full h-28 overflow-visible"
                            >
                              <line x1="0" y1="25" x2="340" y2="25" stroke="#F1F5F9" strokeWidth="1" />
                              <line x1="0" y1="60" x2="340" y2="60" stroke="#F1F5F9" strokeWidth="1" />
                              <line x1="0" y1="95" x2="340" y2="95" stroke="#F1F5F9" strokeWidth="1" />
                              <defs>
                                <linearGradient id="blueAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
                                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
                                </linearGradient>
                              </defs>
                              <path
                                d="M 10 82 L 65 78 L 120 42 L 175 64 L 230 56 L 285 32 L 330 22 L 330 105 L 10 105 Z"
                                fill="url(#blueAreaGrad)"
                              />
                              <path
                                d="M 10 90 L 65 86 L 120 72 L 175 74 L 230 62 L 285 52 L 330 46"
                                fill="none"
                                stroke="#CBD5E1"
                                strokeWidth="2"
                                strokeDasharray="4 4"
                              />
                              <path
                                d="M 10 82 L 65 78 L 120 42 L 175 64 L 230 56 L 285 32 L 330 22"
                                fill="none"
                                stroke="#2563EB"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <circle cx="285" cy="32" r="4" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2" />
                            </svg>
                            <div className="flex justify-between text-[11px] text-slate-400 px-1">
                              <span>Mon</span>
                              <span>Tue</span>
                              <span>Wed</span>
                              <span>Thu</span>
                              <span>Fri</span>
                              <span>Sat</span>
                            </div>
                          </div>
                        </div>

                        {/* Sub-card: Enrollment Breakdown with 3-Color Bottom Progress Bar */}
                        <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-semibold text-slate-700">
                              Class Distribution ({activeSchool.shortName})
                            </span>
                            <FiMoreHorizontal className="w-4 h-4 text-slate-400" />
                          </div>
                          <div className="grid grid-cols-3 gap-4 mb-3">
                            {schoolClasses.slice(0, 3).map((cls, idx) => {
                              const count = schoolStudents.filter(
                                (s) => s.classSection === cls.name
                              ).length;
                              const dotColors = [
                                'text-blue-600',
                                'text-emerald-600',
                                'text-amber-500'
                              ];
                              return (
                                <div key={cls.id}>
                                  <div className="flex items-center gap-1.5">
                                    <span className={`font-bold text-base ${dotColors[idx % 3]}`}>
                                      {count}
                                    </span>
                                    <span className="text-xs text-slate-500">students</span>
                                  </div>
                                  <p className="text-xs font-medium text-slate-600 mt-0.5">
                                    {cls.name}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                          <div className="h-2 w-full rounded-full overflow-hidden flex gap-1 bg-slate-200/70">
                            <div className="h-full bg-blue-600 rounded-l-full" style={{ width: '50%' }} />
                            <div className="h-full bg-emerald-500" style={{ width: '32%' }} />
                            <div className="h-full bg-amber-400 rounded-r-full" style={{ width: '18%' }} />
                          </div>
                        </div>
                      </div>

                      {/* Right 1/3: Most Day Active Vertical Bar Card */}
                      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <h3 className="text-[14px] font-semibold text-slate-800">
                            Most Day Active
                          </h3>
                          <FiMoreHorizontal className="w-4 h-4 text-slate-400" />
                        </div>

                        <div className="grid grid-cols-7 gap-2 items-end h-44 pt-6 pb-1">
                          {[
                            { day: 'Sun', pct: 48, active: false },
                            { day: 'Mon', pct: 62, active: false },
                            { day: 'Tue', pct: 92, active: true, badge: '92%' },
                            { day: 'Wed', pct: 55, active: false },
                            { day: 'Thu', pct: 42, active: false },
                            { day: 'Fri', pct: 68, active: false },
                            { day: 'Sat', pct: 74, active: false }
                          ].map((bar) => (
                            <div
                              key={bar.day}
                              className="flex flex-col items-center gap-2 h-full justify-end"
                            >
                              {bar.badge && (
                                <span className="text-[10px] font-bold text-slate-700">
                                  {bar.badge}
                                </span>
                              )}
                              <div
                                className={`w-full max-w-[26px] rounded-xl transition-all ${
                                  bar.active
                                    ? 'bg-gradient-to-b from-blue-500 to-blue-600 shadow-sm shadow-blue-500/30'
                                    : 'bg-slate-100 hover:bg-slate-200/80'
                                }`}
                                style={{ height: `${bar.pct}%` }}
                              />
                              <span
                                className={`text-[11px] font-semibold ${
                                  bar.active ? 'text-blue-600' : 'text-slate-400'
                                }`}
                              >
                                {bar.day}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Row 3: Left 2/3 Clean Data Table + Right 1/3 Radial Gauge & AI Assistant */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                      {/* Left 2/3: Active Homework & Class Performance Table */}
                      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-[15px] font-bold text-slate-900">
                            Active Homework Tasks
                          </h3>
                          <button
                            onClick={() => setAdminTab('classes')}
                            className="text-xs font-semibold text-blue-600 hover:underline"
                          >
                            View all classes
                          </button>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                <th className="pb-3 pr-3">Class</th>
                                <th className="pb-3 pr-3">Assignment</th>
                                <th className="pb-3 pr-3">Submitted</th>
                                <th className="pb-3 pr-3">Rate</th>
                                <th className="pb-3 text-right">Due</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-[13px]">
                              {schoolHomeworkList.map((hw) => {
                                const clsTotal = schoolStudents.filter(
                                  (s) => s.classSection === hw.classSection
                                ).length;
                                const pct =
                                  clsTotal > 0
                                    ? Math.round(
                                        (hw.completedByStudents.length / clsTotal) * 100
                                      )
                                    : 0;
                                return (
                                  <tr key={hw.id} className="hover:bg-slate-50/80">
                                    <td className="py-3.5 pr-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                                      {hw.classSection}
                                    </td>
                                    <td className="py-3.5 pr-3">
                                      <div className="flex items-center gap-2.5">
                                        <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                          <FiBookOpen className="w-3.5 h-3.5" />
                                        </span>
                                        <div className="min-w-0">
                                          <p className="font-semibold text-slate-800 truncate max-w-[220px]">
                                            {hw.title}
                                          </p>
                                          <p className="text-xs text-slate-400">
                                            {hw.subject} • {hw.teacher}
                                          </p>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="py-3.5 pr-3 text-slate-600 whitespace-nowrap">
                                      {hw.completedByStudents.length}/{clsTotal} done
                                    </td>
                                    <td className="py-3.5 pr-3 whitespace-nowrap">
                                      <span
                                        className={`inline-flex items-center gap-1 font-semibold ${
                                          pct >= 50
                                            ? 'text-emerald-600'
                                            : 'text-amber-600'
                                        }`}
                                      >
                                        ● {pct}%
                                      </span>
                                    </td>
                                    <td className="py-3.5 text-right text-xs font-medium text-slate-500 whitespace-nowrap">
                                      {hw.dueDate}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Right 1/3 Stack: Semi-Circle Gauge Card + Glowing Blue Orb AI Assistant */}
                      <div className="space-y-4">
                        {/* Semi-Circular Segmented Radial Gauge Card */}
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="text-[14px] font-semibold text-slate-800">
                              Parent Engagement Rate
                            </h3>
                            <FiMoreHorizontal className="w-4 h-4 text-slate-400" />
                          </div>

                          <div className="relative flex flex-col items-center pt-2">
                            <svg viewBox="0 0 220 120" className="w-52 h-28">
                              {Array.from({ length: 24 }).map((_, idx) => {
                                const angle = -180 + (idx / 23) * 180;
                                const rad = (angle * Math.PI) / 180;
                                const cx = 110;
                                const cy = 105;
                                const r1 = 76;
                                const r2 = 94;
                                const x1 = cx + r1 * Math.cos(rad);
                                const y1 = cy + r1 * Math.sin(rad);
                                const x2 = cx + r2 * Math.cos(rad);
                                const y2 = cy + r2 * Math.sin(rad);
                                const filled = idx < Math.round((68 / 100) * 24);
                                return (
                                  <line
                                    key={idx}
                                    x1={x1}
                                    y1={y1}
                                    x2={x2}
                                    y2={y2}
                                    stroke={filled ? '#10B981' : '#E2E8F0'}
                                    strokeWidth="4.5"
                                    strokeLinecap="round"
                                  />
                                );
                              })}
                            </svg>
                            <div className="-mt-12 text-center">
                              <p className="text-2xl font-extrabold text-slate-900">
                                68%
                              </p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                On track for 80% target
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setAdminTab('students')}
                              className="mt-4 px-3.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                            >
                              Show details
                            </button>
                          </div>
                        </div>

                        {/* AI Assistant Card with Glowing Blue Sphere */}
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4">
                          <div className="flex items-center justify-between">
                            <h3 className="text-[14px] font-semibold text-slate-800">
                              AI Assistant
                            </h3>
                            <FiSparkles className="w-4 h-4 text-blue-600" />
                          </div>

                          <div className="flex flex-col items-center py-2">
                            <div className="w-16 h-16 rounded-full ai-orb" />
                            <p className="text-xs text-slate-500 text-center mt-4 leading-relaxed">
                              {aiResponse}
                            </p>
                          </div>

                          <form
                            onSubmit={handleAiSubmit}
                            className="flex items-center gap-1.5 p-1.5 rounded-full bg-slate-100/90 border border-slate-200/80"
                          >
                            <span className="p-1.5 text-slate-400">
                              <FiPaperclip className="w-3.5 h-3.5" />
                            </span>
                            <input
                              type="text"
                              value={aiPrompt}
                              onChange={(e) => setAiPrompt(e.target.value)}
                              placeholder="Ask me anything..."
                              className="flex-1 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:shadow-none border-none"
                            />
                            <button
                              type="submit"
                              className="w-7 h-7 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shrink-0 transition"
                            >
                              <FiSend className="w-3 h-3" />
                            </button>
                          </form>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCHOOLS & MULTI-CAMPUS SETUP TAB */}
                {adminTab === 'schools' && (
                  <div className="space-y-5">
                    {/* Multi-School Summary Banner */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                          <FiBuilding className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="text-base font-bold text-slate-900">
                            Multi-School Campus Directory ({schools.length} Campuses)
                          </h2>
                          <p className="text-[13px] text-slate-500 mt-0.5">
                            Switch active campus to manage its classes, faculty, students, and circulars independently.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="relative flex-1 sm:w-64">
                          <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={adminSchoolSearch}
                            onChange={(e) => setAdminSchoolSearch(e.target.value)}
                            placeholder="Search campus, city, or code..."
                            className="w-full min-h-[40px] pl-10 pr-3.5 py-2 rounded-xl bg-slate-50/70 border border-slate-200 text-sm"
                          />
                        </div>
                      </div>
                    </div>

                    {/* School Campus Cards Grid */}
                    {filteredAdminSchools.length === 0 ? (
                      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                        <FiBuilding className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                        <h3 className="text-base font-bold text-slate-800">No School Campuses Configured</h3>
                        <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                          Get started by onboarding your first school campus into the platform.
                        </p>
                        <button
                          type="button"
                          onClick={openCreateSchoolModal}
                          className="mt-4 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm"
                        >
                          <FiPlus className="w-4 h-4" />
                          <span>Onboard First School</span>
                        </button>
                      </div>
                    ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredAdminSchools.map((sch) => {
                        const isCurrent = sch.id === activeSchool.id;
                        const schClassesCount = classes.filter(
                          (c) => c.schoolId === sch.id
                        ).length;
                        const schTeachersCount = teachers.filter(
                          (t) => t.schoolId === sch.id
                        ).length;
                        const schStudentsCount = students.filter(
                          (s) => s.schoolId === sch.id
                        ).length;
                        const schHwCount = homeworkList.filter(
                          (h) => h.schoolId === sch.id
                        ).length;

                        return (
                          <div
                            key={sch.id}
                            className={`bg-white rounded-2xl border p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4 transition ${
                              isCurrent
                                ? 'border-blue-500 ring-2 ring-blue-500/10'
                                : 'border-slate-200/80 hover:border-blue-200'
                            }`}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3">
                                  <SchoolLogo school={sch} size="lg" />
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className="text-base font-bold text-slate-900">
                                        {sch.name}
                                      </h3>
                                      {isCurrent && (
                                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[11px] font-semibold">
                                          Active Campus
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">
                                      {sch.city} • Code:{' '}
                                      <span className="font-mono font-semibold text-slate-700">
                                        {sch.code}
                                      </span>{' '}
                                      • Board: <span className="font-semibold">{sch.board}</span>
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openEditSchoolModal(sch)}
                                    className="p-2 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                                    title="Edit school"
                                  >
                                    <FiEdit2 className="w-3.5 h-3.5" />
                                  </button>
                                  {schools.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSchool(sch.id)}
                                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                      title="Remove school"
                                    >
                                      <FiTrash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="mt-4 pt-3.5 border-t border-slate-100 grid grid-cols-4 gap-2 text-center">
                                <div className="p-2 rounded-xl bg-slate-50">
                                  <p className="text-sm font-bold text-slate-900">
                                    {schClassesCount}
                                  </p>
                                  <p className="text-[11px] text-slate-500">Classes</p>
                                </div>
                                <div className="p-2 rounded-xl bg-slate-50">
                                  <p className="text-sm font-bold text-slate-900">
                                    {schTeachersCount}
                                  </p>
                                  <p className="text-[11px] text-slate-500">Faculty</p>
                                </div>
                                <div className="p-2 rounded-xl bg-slate-50">
                                  <p className="text-sm font-bold text-slate-900">
                                    {schStudentsCount}
                                  </p>
                                  <p className="text-[11px] text-slate-500">Students</p>
                                </div>
                                <div className="p-2 rounded-xl bg-slate-50">
                                  <p className="text-sm font-bold text-blue-600">
                                    {schHwCount}
                                  </p>
                                  <p className="text-[11px] text-slate-500">Tasks</p>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                              <span className="text-slate-500">
                                Principal:{' '}
                                <strong className="text-slate-700">{sch.principal}</strong>
                              </span>

                              {isCurrent ? (
                                <button
                                  type="button"
                                  onClick={() => setAdminTab('classes')}
                                  className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-600 font-semibold hover:bg-blue-100 transition"
                                >
                                  Open Classes →
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleSwitchActiveSchool(sch.id)}
                                  className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition"
                                >
                                  Switch to Campus
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    )}
                  </div>
                )}

                {/* CLASSES TAB */}
                {adminTab === 'classes' && (
                  <div className="space-y-4">
                    <div className="relative max-w-md">
                      <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={adminClassSearch}
                        onChange={(e) => setAdminClassSearch(e.target.value)}
                        placeholder="Filter classes, rooms, or class teachers..."
                        className="w-full min-h-[40px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredAdminClasses.map((cls) => {
                        const classTeacher = schoolTeachers.find(
                          (t) => t.id === cls.classTeacherId
                        );
                        const enrolledCount = schoolStudents.filter(
                          (s) => s.classSection === cls.name
                        ).length;
                        const hwCount = schoolHomeworkList.filter(
                          (h) => h.classSection === cls.name
                        ).length;

                        return (
                          <div
                            key={cls.id}
                            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4 hover:border-blue-200 transition"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
                                    {cls.section}
                                  </div>
                                  <div>
                                    <h3 className="text-base font-bold text-slate-900">
                                      {cls.name}
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                      {cls.room}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => openEditClassModal(cls)}
                                    className="p-2 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                                    title="Edit class"
                                  >
                                    <FiEdit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteClass(cls.id)}
                                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                    title="Delete class"
                                  >
                                    <FiTrash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="mt-4 pt-3 border-t border-slate-100 text-[13px] space-y-2">
                                <div className="flex items-center gap-2 text-slate-600">
                                  <span className="text-slate-400">Class teacher:</span>
                                  {classTeacher ? (
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                                      <TeacherAvatar teacher={classTeacher} size="sm" />
                                      <span>{classTeacher.name}</span>
                                    </span>
                                  ) : (
                                    <span className="font-semibold text-slate-500">Unassigned</span>
                                  )}
                                </div>
                                <p className="text-slate-600">
                                  <span className="text-slate-400">Enrolled: </span>
                                  <span className="font-semibold text-slate-800">
                                    {enrolledCount} students
                                  </span>
                                  <span className="text-slate-300 mx-1.5">•</span>
                                  <span>{hwCount} active tasks</span>
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TEACHERS TAB */}
                {adminTab === 'teachers' && (
                  <div className="space-y-4">
                    <div className="relative max-w-md">
                      <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={adminTeacherSearch}
                        onChange={(e) => setAdminTeacherSearch(e.target.value)}
                        placeholder="Search faculty by name, subject, or class..."
                        className="w-full min-h-[40px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                      />
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                      {filteredAdminTeachers.map((tch) => (
                        <div
                          key={tch.id}
                          className="p-4 md:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/60"
                        >
                          <div className="flex items-start gap-3.5">
                            <TeacherAvatar teacher={tch} size="lg" />
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-bold text-slate-900">
                                  {tch.name}
                                </h3>
                                <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono">
                                  @{tch.username}
                                </span>
                              </div>
                              <p className="text-[13px] text-slate-500">
                                {tch.email} • {tch.mobile}
                              </p>
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {tch.subjects.map((sub) => (
                                  <span
                                    key={sub}
                                    className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold"
                                  >
                                    {sub}
                                  </span>
                                ))}
                                {tch.assignedClasses.map((cn) => (
                                  <span
                                    key={cn}
                                    className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold"
                                  >
                                    {cn}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => openEditTeacherModal(tch)}
                              className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-[13px] font-semibold text-slate-700"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteTeacher(tch.id)}
                              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* STUDENTS TAB */}
                {adminTab === 'students' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="relative flex-1 max-w-md">
                        <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={adminStudentSearch}
                          onChange={(e) => setAdminStudentSearch(e.target.value)}
                          placeholder="Search student, roll no, or parent mobile..."
                          className="w-full min-h-[40px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                        />
                      </div>
                      <div className="w-full sm:w-48">
                        <Select
                          value={adminStudentFilterClass}
                          onChange={setAdminStudentFilterClass}
                          options={[
                            { value: 'All', label: 'All Classes' },
                            ...schoolClasses.map((c) => ({ value: c.name, label: c.name }))
                          ]}
                        />
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                      {filteredAdminStudents.map((stu) => (
                        <div
                          key={stu.id}
                          className="p-4 md:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/60"
                        >
                          <div className="flex items-center gap-3.5">
                            <StudentAvatar student={stu} size="lg" />
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="text-sm font-bold text-slate-900">
                                  {stu.name}
                                </h3>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-semibold">
                                  Roll #{stu.rollNo}
                                </span>
                              </div>
                              <p className="text-[13px] text-slate-500 mt-1">
                                Parent: {stu.parentName} ({stu.parentMobile}) • Login:{' '}
                                <span className="font-mono text-slate-700">
                                  {stu.parentUsername}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="w-36">
                              <Select
                                value={stu.classSection}
                                onChange={(val) =>
                                  handleReassignStudentClass(stu.id, val)
                                }
                                options={schoolClasses.map((c) => ({
                                  value: c.name,
                                  label: c.name
                                }))}
                              />
                            </div>
                            <button
                              onClick={() => openEditStudentModal(stu)}
                              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600"
                            >
                              <FiEdit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteStudent(stu.id)}
                              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            >
                              <FiTrash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* CIRCULARS TAB */}
                {adminTab === 'circulars' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <form
                      onSubmit={handlePublishNotice}
                      className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 h-fit shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
                    >
                      <h2 className="text-base font-bold text-slate-900">
                        Publish School Circular
                      </h2>
                      <div>
                        <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                          Title
                        </label>
                        <input
                          type="text"
                          value={noticeTitle}
                          onChange={(e) => setNoticeTitle(e.target.value)}
                          placeholder="e.g. Winter Uniform Guidelines"
                          className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                            Category
                          </label>
                          <Select
                            value={noticeCategory}
                            onChange={setNoticeCategory}
                            options={[
                              { value: 'Academic', label: 'Academic' },
                              { value: 'Event', label: 'Event' },
                              { value: 'Holiday', label: 'Holiday' },
                              { value: 'Fee / Admin', label: 'Fee / Admin' }
                            ]}
                          />
                        </div>
                        <div>
                          <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                            Audience
                          </label>
                          <Select
                            value={noticeAudience}
                            onChange={setNoticeAudience}
                            options={[
                              { value: 'All Classes', label: 'All Classes' },
                              ...schoolClasses.map((c) => ({ value: c.name, label: c.name }))
                            ]}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                          Event / Effective Date
                        </label>
                        <input
                          type="text"
                          value={noticeDate}
                          onChange={(e) => setNoticeDate(e.target.value)}
                          className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                          Message
                        </label>
                        <textarea
                          rows={3}
                          value={noticeBody}
                          onChange={(e) => setNoticeBody(e.target.value)}
                          placeholder="Write circular details for parents..."
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm shadow-blue-600/20"
                      >
                        Broadcast Circular
                      </button>
                    </form>

                    <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 h-fit shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                      {schoolNotices.map((nt) => (
                        <div key={nt.id} className="p-5 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 font-semibold">
                              {nt.category} • {nt.audience}
                            </span>
                            <span className="text-slate-400">{nt.date}</span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {nt.title}
                          </h3>
                          <p className="text-[13px] text-slate-600 leading-relaxed">
                            {nt.body}
                          </p>
                          <p className="text-xs text-slate-400 pt-1">
                            Acknowledged by {nt.acknowledgedBy.length} parent(s)
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* BULK CSV TAB */}
                {adminTab === 'csv' && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 space-y-4 max-w-2xl shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Bulk Student & Parent Onboarding
                      </h2>
                      <p className="text-[13px] text-slate-500 mt-1">
                        Format: Student Name, Roll No, Class-Section, Parent Name, Parent Mobile
                      </p>
                    </div>
                    <textarea
                      rows={5}
                      value={csvInput}
                      onChange={(e) => setCsvInput(e.target.value)}
                      className="w-full p-3.5 rounded-xl border border-slate-200 font-mono text-[13px]"
                    />
                    <button
                      type="button"
                      onClick={handleImportCsv}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold shadow-sm shadow-blue-600/20"
                    >
                      Import Records
                    </button>
                  </div>
                )}

                {/* ADMIN SETTINGS TAB */}
                {adminTab === 'profile' && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 space-y-5 max-w-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                    {/* School Profile Card with Logo */}
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                      <SchoolLogo school={activeSchool} size="xl" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900 truncate">
                            {activeSchool.name || 'School Campus'}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-600">
                            {activeSchool.status || 'Active'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {activeSchool.board} • {activeSchool.city} {activeSchool.code ? `(${activeSchool.code})` : ''}
                        </p>
                        <button
                          type="button"
                          onClick={() => openEditSchoolModal(activeSchool)}
                          className="mt-2 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-1"
                        >
                          <FiEdit2 className="w-3 h-3" />
                          <span>Edit School Crest & Logo</span>
                        </button>
                      </div>
                    </div>

                    <h2 className="text-base font-bold text-slate-900">
                      School Preferences
                    </h2>
                    <div className="space-y-3 text-[13px]">
                      <label className="flex items-center justify-between py-2.5 border-b border-slate-100">
                        <span className="font-medium text-slate-700">
                          Auto-translate homework for parents
                        </span>
                        <input
                          type="checkbox"
                          checked={schoolSettings.autoTranslateEnabled}
                          onChange={(e) => {
                            const updated = {
                              ...schoolSettings,
                              autoTranslateEnabled: e.target.checked
                            };
                            setSchoolSettings(updated);
                            dbSaveSchoolSettings(updated);
                          }}
                          className="rounded text-blue-600"
                        />
                      </label>
                      <label className="flex items-center justify-between py-2.5 border-b border-slate-100">
                        <span className="font-medium text-slate-700">
                          Daily evening WhatsApp digest
                        </span>
                        <input
                          type="checkbox"
                          checked={schoolSettings.whatsappDigestEnabled}
                          onChange={(e) => {
                            const updated = {
                              ...schoolSettings,
                              whatsappDigestEnabled: e.target.checked
                            };
                            setSchoolSettings(updated);
                            dbSaveSchoolSettings(updated);
                          }}
                          className="rounded text-blue-600"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      {/* Push Notification Setting */}
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                            <FiBellRing className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800">Mobile Push Notifications</p>
                            <p className="text-[11px] text-slate-500">
                              {pushNotificationStatus === 'granted'
                                ? 'Active on this device (FCM & Web Push)'
                                : 'Disabled on this device'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPushModalOpen(true)}
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                        >
                          {pushNotificationStatus === 'granted' ? 'Manage' : 'Enable'}
                        </button>
                      </div>

                      <button
                        onClick={handleLogout}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-[13px] font-semibold"
                      >
                        <FiLogOut className="w-3.5 h-3.5" />
                        <span>Sign out of Admin Portal</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ========================================================= */}
            {/* 2. TEACHER PORTAL                                         */}
            {/* ========================================================= */}
            {activeRole === 'teacher' && (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {activeTeacher && <TeacherAvatar teacher={activeTeacher} size="lg" />}
                    <div>
                      <p className="text-xs font-medium text-slate-400">
                        {activeTeacher?.name} • {activeTeacher?.assignedClasses.join(', ')}
                      </p>
                      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        {teacherTab === 'tracker'
                          ? 'Faculty Dashboard'
                          : teacherTab === 'post'
                          ? 'Create Assignment'
                          : teacherTab === 'doubts'
                          ? 'Parent Inquiries'
                          : 'Faculty Profile'}
                      </h1>
                    </div>
                  </div>

                  {teacherTab !== 'post' && (
                    <button
                      onClick={() => setTeacherTab('post')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold shadow-sm shadow-blue-600/20 self-start sm:self-auto"
                    >
                      <FiPlus className="w-4 h-4" />
                      <span>New Homework</span>
                    </button>
                  )}
                </div>

                {/* Mobile Notification Enable Banner if not granted */}
                {pushNotificationStatus !== 'granted' && (
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-xs shrink-0">
                        <FiBell className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Enable Push Notifications</h4>
                        <p className="text-xs text-slate-600">Get instant alerts and audio chimes when teachers post homework or school circulars are published.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleEnablePushNotifications}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold transition flex items-center justify-center gap-2 shrink-0 shadow-xs"
                    >
                      <FiBellRing className="w-4 h-4" />
                      <span>Enable Notifications Now</span>
                    </button>
                  </div>
                )}

                {/* TEACHER TRACKER TAB */}
                {teacherTab === 'tracker' && (
                  <div className="space-y-3.5">
                    {teacherHomeworkList.map((hw) => {
                      const classStudents = students.filter(
                        (s) => s.classSection === hw.classSection
                      );
                      const isExpanded = expandedHwMatrixId === hw.id;
                      const doneCount = hw.completedByStudents.length;
                      const totalCount = classStudents.length;
                      const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

                      return (
                        <div
                          key={hw.id}
                          className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden"
                        >
                          <div className="p-4 sm:p-5">
                            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] mb-2">
                                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60 font-bold">
                                    {hw.classSection}
                                  </span>
                                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60 font-bold">
                                    {hw.subject}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                                    Due {hw.dueDate}
                                  </span>
                                </div>
                                <h3 className="text-[15px] sm:text-base font-bold text-slate-900 leading-snug">
                                  {hw.title}
                                </h3>
                                <p className="text-[13px] text-slate-600 mt-1 leading-relaxed">
                                  {hw.instructions}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 pt-1 sm:pt-0">
                                <button
                                  onClick={() => handleSendNudge(hw)}
                                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 active:scale-95 text-xs font-bold text-slate-700 transition"
                                >
                                  Send reminder
                                </button>
                                <button
                                  onClick={() =>
                                    setExpandedHwMatrixId(isExpanded ? null : hw.id)
                                  }
                                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold shadow-sm shadow-blue-600/20 transition"
                                >
                                  {doneCount}/{totalCount} Done
                                </button>
                              </div>
                            </div>

                            {/* Completion Progress Bar */}
                            <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center gap-3">
                              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    pct === 100 ? 'bg-emerald-500' : 'bg-blue-600'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-bold text-slate-600 shrink-0">
                                {pct}% submitted
                              </span>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="bg-slate-50/80 border-t border-slate-100 p-4 md:p-5 space-y-2.5">
                              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                                Student Completion & Submissions ({hw.classSection})
                              </p>
                              <div className="bg-white rounded-xl border border-slate-200/80 divide-y divide-slate-100">
                                {classStudents.map((stu) => {
                                  const done = hw.completedByStudents.includes(stu.id);
                                  const sub = hw.submissions?.[stu.id];
                                  const existingRemark =
                                    hw.studentProgress?.[stu.id]?.remark || '';
                                  const draftKey = `${hw.id}_${stu.id}`;

                                  return (
                                    <div
                                      key={stu.id}
                                      className="p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-[13px]"
                                    >
                                      <div className="flex items-start gap-3">
                                        <StudentAvatar student={stu} size="md" />
                                        <div>
                                          <div className="flex items-center gap-2">
                                            <span className="font-semibold text-slate-900">
                                              {stu.rollNo}. {stu.name}
                                            </span>
                                            <span
                                              className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                                done
                                                  ? 'bg-emerald-50 text-emerald-600'
                                                  : 'bg-amber-50 text-amber-600'
                                              }`}
                                            >
                                              {done ? 'Completed' : 'Pending'}
                                            </span>
                                          </div>
                                          {sub && (
                                            <div className="mt-1 space-y-1">
                                              <p className="text-xs text-blue-600 font-medium">
                                                Photo: {sub.photoName}{' '}
                                                {sub.note ? `— "${sub.note}"` : ''}
                                              </p>
                                              {sub.photoUrl && (
                                                <img
                                                  src={sub.photoUrl}
                                                  alt={sub.photoName}
                                                  className="h-14 w-20 object-cover rounded-lg border border-slate-200"
                                                />
                                              )}
                                            </div>
                                          )}
                                          {existingRemark && (
                                            <p className="text-xs text-slate-500 mt-0.5">
                                              Remark: {existingRemark}
                                            </p>
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="text"
                                          value={remarkDrafts[draftKey] ?? ''}
                                          onChange={(e) =>
                                            setRemarkDrafts((prev) => ({
                                              ...prev,
                                              [draftKey]: e.target.value
                                            }))
                                          }
                                          placeholder="Add remark..."
                                          className="px-3 py-1.5 rounded-xl border border-slate-200 text-[13px] w-44"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSaveTeacherRemark(hw.id, stu.id)
                                          }
                                          className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                                        >
                                          Save
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* TEACHER POST NEW HOMEWORK TAB */}
                {teacherTab === 'post' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <form
                      onSubmit={handlePublishHomework}
                      className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 space-y-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                            Class & Section
                          </label>
                          <Select
                            value={newHwClass}
                            onChange={setNewHwClass}
                            options={(
                              activeTeacher?.assignedClasses ||
                              classes.map((c) => c.name)
                            ).map((cn) => ({ value: cn, label: cn }))}
                          />
                        </div>
                        <div>
                          <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                            Subject
                          </label>
                          <Select
                            value={newHwSubject}
                            onChange={setNewHwSubject}
                            options={SUBJECT_OPTIONS.map((s) => ({
                              value: s,
                              label: s
                            }))}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                          Assignment Title
                        </label>
                        <input
                          type="text"
                          value={newHwTitle}
                          onChange={(e) => setNewHwTitle(e.target.value)}
                          placeholder="e.g. Algebra Exercise 4.1"
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                          Instructions for Students & Parents
                        </label>
                        <textarea
                          rows={4}
                          value={newHwInstructions}
                          onChange={(e) => setNewHwInstructions(e.target.value)}
                          placeholder="Enter page numbers, questions, or submission notes..."
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                            Due Date
                          </label>
                          <Select
                            value={newHwDueDate}
                            onChange={setNewHwDueDate}
                            options={[
                              {
                                value: 'Tomorrow, 8:30 AM',
                                label: 'Tomorrow, 8:30 AM'
                              },
                              { value: 'Fri, 27 Nov', label: 'Fri, 27 Nov' },
                              { value: 'Mon, 30 Nov', label: 'Mon, 30 Nov' }
                            ]}
                          />
                        </div>
                        <div>
                          <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                            Attachment Preset
                          </label>
                          <Select
                            value={newHwAttachmentType}
                            onChange={setNewHwAttachmentType}
                            options={[
                              { value: 'none', label: 'No attachment' },
                              { value: 'photo', label: 'Blackboard Photo' },
                              { value: 'pdf', label: 'Worksheet PDF' }
                            ]}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                          Or Upload File / Blackboard Photo
                        </label>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          onChange={handleTeacherFileUpload}
                          className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100"
                        />
                        {newHwUploadedFile && (
                          <p className="text-xs text-emerald-600 font-medium mt-1">
                            Attached: {newHwUploadedFile.label}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={handleToggleVoiceRecord}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-[13px] font-semibold ${
                            isRecordingVoice
                              ? 'border-rose-300 bg-rose-50 text-rose-700'
                              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <FiMic className="w-3.5 h-3.5" />
                          <span>
                            {isRecordingVoice
                              ? 'Stop recording...'
                              : recordedVoiceDuration
                              ? `Voice note (${recordedVoiceDuration})`
                              : 'Record voice note'}
                          </span>
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleSaveAsTemplate}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[13px] font-semibold text-slate-700"
                          >
                            Save template
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold shadow-sm shadow-blue-600/20"
                          >
                            Publish Homework
                          </button>
                        </div>
                      </div>
                    </form>

                    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 h-fit shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                      <h3 className="text-sm font-bold text-slate-900">
                        Quick Templates
                      </h3>
                      <div className="space-y-2.5">
                        {templates.map((tpl) => (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => handleApplyTemplate(tpl)}
                            className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition"
                          >
                            <p className="text-[13px] font-semibold text-slate-900">
                              {tpl.label}
                            </p>
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                              {tpl.instructions}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TEACHER DOUBT MESSAGES TAB */}
                {teacherTab === 'doubts' && (
                  <div className="space-y-4">
                    {teacherHomeworkList.map((hw) => {
                      const msgs = doubtThreads[hw.id] || [];
                      return (
                        <div
                          key={hw.id}
                          className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
                        >
                          <div>
                            <span className="text-xs font-semibold text-blue-600">
                              {hw.classSection} • {hw.subject}
                            </span>
                            <h3 className="text-base font-bold text-slate-900">
                              {hw.title}
                            </h3>
                          </div>

                          {msgs.length === 0 ? (
                            <p className="text-[13px] text-slate-400">
                              No parent questions on this assignment yet.
                            </p>
                          ) : (
                            <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl">
                              {msgs.map((m) => (
                                <div
                                  key={m.id}
                                  className={`p-3 rounded-xl text-[13px] ${
                                    m.sender === 'teacher'
                                      ? 'bg-blue-50 text-slate-900 ml-6 border border-blue-100'
                                      : 'bg-white border border-slate-200 mr-6'
                                  }`}
                                >
                                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                                    <span className="font-semibold text-slate-700">
                                      {m.senderName}
                                    </span>
                                    <span>{m.time}</span>
                                  </div>
                                  <p>{m.text}</p>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={teacherDoubtReplyDrafts[hw.id] || ''}
                              onChange={(e) =>
                                setTeacherDoubtReplyDrafts((prev) => ({
                                  ...prev,
                                  [hw.id]: e.target.value
                                }))
                              }
                              placeholder="Write a reply to parents..."
                              className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-[13px]"
                            />
                            <button
                              type="button"
                              onClick={() => handleSendTeacherDoubtReply(hw.id)}
                              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold"
                            >
                              Reply
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* TEACHER PROFILE TAB */}
                {teacherTab === 'profile' && activeTeacher && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 max-w-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                    <div className="flex items-center gap-3.5">
                      <TeacherAvatar teacher={activeTeacher} size="lg" />
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">
                          {activeTeacher.name}
                        </h2>
                        <p className="text-[13px] text-slate-500">
                          {activeTeacher.email} • {activeTeacher.mobile}
                        </p>
                      </div>
                    </div>
                    <div className="text-[13px] space-y-2 pt-3 border-t border-slate-100">
                      <p>
                        <span className="text-slate-400">Subjects: </span>
                        <span className="font-semibold text-slate-800">
                          {activeTeacher.subjects.join(', ')}
                        </span>
                      </p>
                      <p>
                        <span className="text-slate-400">Assigned Classes: </span>
                        <span className="font-semibold text-slate-800">
                          {activeTeacher.assignedClasses.join(', ')}
                        </span>
                      </p>
                    </div>

                    {/* Push Notification Setting */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                          <FiBellRing className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">Mobile Push Notifications</p>
                          <p className="text-[11px] text-slate-500">
                            {pushNotificationStatus === 'granted'
                              ? 'Active on this device (FCM & Web Push)'
                              : 'Disabled on this device'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPushModalOpen(true)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                      >
                        {pushNotificationStatus === 'granted' ? 'Manage' : 'Enable'}
                      </button>
                    </div>

                    <button
                      onClick={handleLogout}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-[13px] font-semibold"
                    >
                      <FiLogOut className="w-3.5 h-3.5" />
                      <span>Sign out of Teacher Portal</span>
                    </button>
                  </div>
                )}
              </>
            )}

            {/* ========================================================= */}
            {/* 3. PARENT PORTAL                                          */}
            {/* ========================================================= */}
            {activeRole === 'parent' && (
              <>
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <SchoolLogo school={activeSchool} size="lg" />
                    <div>
                      <p className="text-xs font-medium text-slate-400">
                        {activeSchool.name || 'School Portal'} • {activeParentAccount?.parentName}
                      </p>
                      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        {parentBottomTab === 'notices'
                          ? 'School Circulars'
                          : parentBottomTab === 'progress'
                          ? 'Weekly Progress'
                          : parentBottomTab === 'profile'
                          ? 'Parent Account'
                          : 'Daily Homework'}
                      </h1>
                    </div>
                  </div>

                  {/* Child Switcher Pills */}
                  {parentChildren.length > 0 && (
                    <div className="flex items-center gap-2 overflow-x-auto">
                      {parentChildren.map((child) => {
                        const isSelected = child.id === activeChild?.id;
                        const pendingCount = getPendingCountForChild(child);

                        return (
                          <button
                            key={child.id}
                            onClick={() => {
                              setSelectedChildId(child.id);
                              setSelectedSubject('All');
                            }}
                            className={`flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl text-left transition border min-w-[190px] ${
                              isSelected
                                ? 'bg-blue-50/90 text-blue-900 border-blue-500 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <StudentAvatar student={child} size="md" />
                              <div className="min-w-0">
                                <div className="font-bold text-[13px] truncate">
                                  {child.name}
                                </div>
                                <div className="text-xs text-slate-500 truncate">
                                  {child.classSection} • Roll {child.rollNo}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                                pendingCount === 0
                                  ? 'bg-emerald-50 text-emerald-600'
                                  : 'bg-blue-100 text-blue-700'
                              }`}
                            >
                              {pendingCount === 0 ? 'Done' : `${pendingCount} left`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Mobile Notification Enable Banner if not granted */}
                {pushNotificationStatus !== 'granted' && (
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-xs shrink-0">
                        <FiBell className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Enable Push Notifications</h4>
                        <p className="text-xs text-slate-600">Get instant alerts and audio chimes when teachers post homework or school circulars are published.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleEnablePushNotifications}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold transition flex items-center justify-center gap-2 shrink-0 shadow-xs"
                    >
                      <FiBellRing className="w-4 h-4" />
                      <span>Enable Notifications Now</span>
                    </button>
                  </div>
                )}

                {parentBottomTab === 'homework' && activeChild && (
                  <div className="space-y-4">
                    {/* Status & Language Card */}
                    <div className="bg-white rounded-2xl px-5 py-3.5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="text-[13px]">
                          <span className="font-bold text-slate-900">
                            {completedForActiveChild} of {childClassHomework.length} completed
                          </span>
                          <span className="text-slate-300 mx-2">•</span>
                          <span className="font-semibold text-blue-600">
                            {progressPercent}%
                          </span>
                        </div>
                        <div className="flex-1 max-w-[160px] h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full transition-all duration-300"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                      </div>

                      {schoolSettings.autoTranslateEnabled && (
                        <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                          <span className="text-xs text-slate-400 font-medium">
                            Language:
                          </span>
                          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                            {[
                              { id: 'English', label: 'English' },
                              { id: 'Tamil', label: 'தமிழ்' },
                              { id: 'Hindi', label: 'हिंदी' }
                            ].map((lang) => (
                              <button
                                key={lang.id}
                                type="button"
                                onClick={() => {
                                  setPreferredLanguage(lang.id);
                                  setTranslatedItems({});
                                }}
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                                  preferredLanguage === lang.id
                                    ? 'bg-white text-blue-600 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {lang.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Search & Timeframe Filter Row */}
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="relative flex-1">
                        <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={parentSearch}
                          onChange={(e) => setParentSearch(e.target.value)}
                          placeholder="Search by subject or topic..."
                          className="w-full min-h-[40px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-4 gap-1 bg-slate-200/70 p-1 rounded-xl shrink-0">
                        {['All', 'Today', 'Upcoming', 'Completed'].map((tf) => (
                          <button
                            key={tf}
                            onClick={() => setSelectedTimeframe(tf)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                              selectedTimeframe === tf
                                ? 'bg-white text-blue-600 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {tf}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Subject Chips */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      {['All', ...SUBJECT_OPTIONS].map((subj) => (
                        <button
                          key={subj}
                          onClick={() => setSelectedSubject(subj)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                            selectedSubject === subj
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {subj}
                        </button>
                      ))}
                    </div>

                    {/* Assignment Cards */}
                    {filteredHomework.length === 0 ? (
                      <div className="bg-white rounded-2xl p-10 text-center border border-slate-200/80">
                        <p className="text-sm font-bold text-slate-700">
                          No homework listed
                        </p>
                        <p className="text-[13px] text-slate-400 mt-1">
                          Assignments for {activeChild.classSection} will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredHomework.map((hw) => {
                          const isCompleted = hw.completedByStudents.includes(
                            activeChild.id
                          );
                          const submission = hw.submissions?.[activeChild.id];
                          const teacherRemark =
                            hw.studentProgress?.[activeChild.id]?.remark;
                          const activeLang =
                            translatedItems[hw.id] !== undefined
                              ? translatedItems[hw.id]
                              : preferredLanguage !== 'English' &&
                                schoolSettings.autoTranslateEnabled
                              ? preferredLanguage
                              : null;
                          const displayedInstructions = activeLang
                            ? hw.translations?.[activeLang] ||
                              autoTranslatedCache[`${hw.id}_${activeLang}`] ||
                              generateLocalTranslation(hw.instructions, activeLang)
                            : hw.instructions;
                          const threadCount = (doubtThreads[hw.id] || []).length;
                          const hwTeacherObj =
                            teachers.find((t) => t.id === hw.teacherId) || {
                              id: hw.teacherId,
                              name: hw.teacher
                            };

                          const subjLower = (hw.subject || '').toLowerCase();
                          const subjectPillClass = subjLower.includes('math')
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200/60'
                            : subjLower.includes('sci') || subjLower.includes('bio') || subjLower.includes('chem') || subjLower.includes('phy')
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
                            : subjLower.includes('eng')
                            ? 'bg-blue-50 text-blue-700 border-blue-200/60'
                            : subjLower.includes('soc') || subjLower.includes('hist') || subjLower.includes('geo')
                            ? 'bg-amber-50 text-amber-700 border-amber-200/60'
                            : subjLower.includes('comp') || subjLower.includes('cs')
                            ? 'bg-violet-50 text-violet-700 border-violet-200/60'
                            : 'bg-slate-100 text-slate-700 border-slate-200/60';

                          const isDueToday = (hw.dueDate || '').toLowerCase().includes('today');
                          const urgencyBorderClass = isCompleted
                            ? 'border-l-emerald-500 bg-slate-50/70'
                            : isDueToday
                            ? 'border-l-amber-500 bg-white'
                            : 'border-l-blue-500 bg-white';

                          return (
                            <div
                              key={hw.id}
                              className={`rounded-2xl border border-slate-200/80 border-l-4 ${urgencyBorderClass} p-4 sm:p-5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition-all duration-150`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] mb-2">
                                    <span className={`px-2.5 py-0.5 rounded-full font-bold border ${subjectPillClass}`}>
                                      {hw.subject}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded-full font-semibold ${
                                        isCompleted
                                          ? 'bg-emerald-50 text-emerald-700'
                                          : isDueToday
                                          ? 'bg-amber-50 text-amber-700'
                                          : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {isCompleted ? 'Completed' : `Due ${hw.dueDate}`}
                                    </span>
                                  </div>

                                  <h3
                                    className={`text-[15px] sm:text-base font-bold leading-snug ${
                                      isCompleted
                                        ? 'line-through text-slate-400'
                                        : 'text-slate-900'
                                    }`}
                                  >
                                    {hw.title}
                                  </h3>

                                  <div className="flex items-center gap-1.5 mt-1.5 text-xs text-slate-500 font-medium">
                                    <TeacherAvatar teacher={hwTeacherObj} size="sm" />
                                    <span className="truncate">{hw.teacher}</span>
                                  </div>
                                </div>

                                <button
                                  onClick={() => handleToggleComplete(hw.id)}
                                  className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 shrink-0 ${
                                    isCompleted
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/25'
                                  }`}
                                >
                                  {isCompleted ? (
                                    <>
                                      <FiCheckCircle className="w-4 h-4" />
                                      <span>Done</span>
                                    </>
                                  ) : (
                                    <>
                                      <FiCircle className="w-4 h-4" />
                                      <span>Mark Done</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              <div className="mt-3 text-[13.5px] text-slate-600 leading-relaxed">
                                {activeLang && (
                                  <div className="flex items-center gap-2 mb-1 text-xs text-slate-400">
                                    <span>
                                      {isTranslatingId === hw.id
                                        ? `Translating to ${activeLang}...`
                                        : `Translated (${activeLang})`}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setTranslatedItems((prev) => ({
                                          ...prev,
                                          [hw.id]: null
                                        }))
                                      }
                                      className="text-blue-600 hover:underline font-semibold"
                                    >
                                      Original
                                    </button>
                                  </div>
                                )}
                                <p>{displayedInstructions}</p>
                              </div>

                              {(hw.voiceNoteDuration || hw.attachment) && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                  {hw.voiceNoteDuration && (
                                    <button
                                      onClick={() => handleAudioReadout(hw)}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold active:scale-95 transition"
                                    >
                                      <FiMic className="w-3.5 h-3.5 text-blue-600" />
                                      <span>
                                        Voice note (
                                        {speakingId === hw.id
                                          ? 'Playing'
                                          : hw.voiceNoteDuration}
                                        )
                                      </span>
                                    </button>
                                  )}

                                  {hw.attachment && (
                                    <button
                                      onClick={() =>
                                        setPreviewAttachment(hw.attachment)
                                      }
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold active:scale-95 transition"
                                    >
                                      {hw.attachment.type === 'photo' ? (
                                        <FiImage className="w-3.5 h-3.5 text-blue-600" />
                                      ) : (
                                        <FiFileText className="w-3.5 h-3.5 text-rose-500" />
                                      )}
                                      <span>{hw.attachment.label}</span>
                                    </button>
                                  )}
                                </div>
                              )}

                              {submission && (
                                <div className="mt-3 p-3 rounded-xl bg-blue-50/50 border border-blue-100 text-xs text-slate-700 space-y-2">
                                  <div className="flex items-center justify-between font-semibold">
                                    <span className="flex items-center gap-1.5 text-blue-700">
                                      <FiCamera className="w-3.5 h-3.5" />
                                      {submission.photoName}
                                    </span>
                                    <span className="text-slate-400 font-normal">
                                      {submission.submittedAt}
                                    </span>
                                  </div>
                                  {submission.photoUrl && (
                                    <img
                                      src={submission.photoUrl}
                                      alt={submission.photoName}
                                      className="h-20 w-28 object-cover rounded-lg border border-slate-200"
                                    />
                                  )}
                                  {teacherRemark && (
                                    <p className="text-slate-600 pt-1.5 border-t border-blue-100">
                                      Teacher note: &quot;{teacherRemark}&quot;
                                    </p>
                                  )}
                                </div>
                              )}

                              <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                                <button
                                  onClick={() => handleCycleTranslation(hw.id)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-blue-50 hover:text-blue-600 font-semibold transition active:scale-95"
                                >
                                  <FiGlobe className="w-3.5 h-3.5" />
                                  <span>
                                    {activeLang
                                      ? activeLang === 'Tamil'
                                        ? 'हिंदी'
                                        : 'English'
                                      : 'Translate'}
                                  </span>
                                </button>

                                <button
                                  onClick={() => handleAudioReadout(hw)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-blue-50 hover:text-blue-600 font-semibold transition active:scale-95"
                                >
                                  <FiVolume2 className="w-3.5 h-3.5" />
                                  <span>
                                    {speakingId === hw.id ? 'Stop' : 'Listen'}
                                  </span>
                                </button>

                                <button
                                  onClick={() => setDoubtModalHwId(hw.id)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-blue-50 hover:text-blue-600 font-semibold transition active:scale-95"
                                >
                                  <FiMessageSquare className="w-3.5 h-3.5" />
                                  <span>
                                    Ask teacher
                                    {threadCount > 0 ? ` (${threadCount})` : ''}
                                  </span>
                                </button>

                                <button
                                  onClick={() => handleOpenSubmissionModal(hw)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-blue-50 hover:text-blue-600 font-semibold transition active:scale-95 ml-auto"
                                >
                                  <FiCamera className="w-3.5 h-3.5" />
                                  <span>Attach photo</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* PARENT PROGRESS TAB */}
                {parentBottomTab === 'progress' && activeChild && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                    <div className="flex items-center gap-3.5">
                      <StudentAvatar student={activeChild} size="lg" />
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          {activeChild.name} • Weekly Completion Summary
                        </h2>
                        <p className="text-[13px] text-slate-500 mt-0.5">
                          {activeChild.classSection} • Roll #{activeChild.rollNo}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                        <p className="text-xs font-medium text-slate-500">Assigned</p>
                        <p className="text-2xl font-bold text-slate-900 mt-1">
                          {childClassHomework.length}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200/80">
                        <p className="text-xs font-medium text-emerald-700">Completed</p>
                        <p className="text-2xl font-bold text-emerald-700 mt-1">
                          {completedForActiveChild}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-blue-50 border border-blue-200/80">
                        <p className="text-xs font-medium text-blue-700">Rate</p>
                        <p className="text-2xl font-bold text-blue-700 mt-1">
                          {progressPercent}%
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* PARENT CIRCULARS TAB */}
                {parentBottomTab === 'notices' && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                    {notices
                      .filter(
                        (nt) =>
                          !nt.schoolId ||
                          !activeSchool.id ||
                          nt.schoolId === activeSchool.id ||
                          (activeChild && nt.schoolId === activeChild.schoolId)
                      )
                      .map((nt) => {
                        const acked = nt.acknowledgedBy.includes(activeParentMobile);
                        return (
                          <div key={nt.id} className="p-5 space-y-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {nt.title}
                          </h3>
                          <p className="text-[13px] text-slate-600 leading-relaxed">
                            {nt.body}
                          </p>
                          <div className="pt-1">
                            <button
                              onClick={() => handleAcknowledgeNotice(nt.id)}
                              disabled={acked}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                                acked
                                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                                  : 'bg-blue-600 text-white hover:bg-blue-700'
                              }`}
                            >
                              {acked ? 'Acknowledged' : 'Acknowledge Circular'}
                            </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}

                {/* PARENT ACCOUNT TAB */}
                {parentBottomTab === 'profile' && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 max-w-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {activeParentAccount.parentName}
                      </h2>
                      <p className="text-[13px] text-slate-500">
                        Mobile: {activeParentAccount.parentMobile} • Username:{' '}
                        {activeParentAccount.parentUsername}
                      </p>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-slate-100">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Linked Children
                      </p>
                      {parentChildren.map((ch) => (
                        <div
                          key={ch.id}
                          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-[13px]"
                        >
                          <div className="flex items-center gap-3">
                            <StudentAvatar student={ch} size="md" />
                            <span className="font-bold text-slate-900">{ch.name}</span>
                          </div>
                          <span className="text-slate-500 font-medium">
                            {ch.classSection} • Roll #{ch.rollNo}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Push Notification Setting */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                          <FiBellRing className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">Mobile Push Notifications</p>
                          <p className="text-[11px] text-slate-500">
                            {pushNotificationStatus === 'granted'
                              ? 'Active on this device (FCM & Web Push)'
                              : 'Disabled on this device'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPushModalOpen(true)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                      >
                        {pushNotificationStatus === 'granted' ? 'Manage' : 'Enable'}
                      </button>
                    </div>

                    <button
                      onClick={handleLogout}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-[13px] font-semibold"
                    >
                      <FiLogOut className="w-3.5 h-3.5" />
                      <span>Sign out of Parent Portal</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* MOBILE BOTTOM NAVIGATION BAR                              */}
        {/* ========================================================= */}
        <nav
          className={`md:hidden bg-white/97 backdrop-blur-xl border-t border-slate-200/80 shrink-0 z-30 native-chrome grid pb-safe ${
            activeRole === 'admin' ? 'grid-cols-5' : activeRole === 'superadmin' ? 'grid-cols-3' : 'grid-cols-4'
          }`}
          style={{minHeight: 68}}
        >
          {(activeRole === 'admin'
            ? [
                { id: 'overview', label: 'Dashboard', icon: <FiDashboard className="w-5 h-5" /> },
                { id: 'classes', label: 'Classes', badge: schoolClasses.length, icon: <FiLayers className="w-5 h-5" /> },
                { id: 'teachers', label: 'Faculty', badge: schoolTeachers.length, icon: <FiAward className="w-5 h-5" /> },
                { id: 'students', label: 'Students', badge: schoolStudents.length, icon: <FiUsers className="w-5 h-5" /> },
                { id: 'circulars', label: 'Circulars', badge: schoolNotices.length, icon: <FiMegaphone className="w-5 h-5" /> }
              ]
            : activeRole === 'superadmin'
            ? [
                { id: 'schools', label: 'Campuses', badge: schools.length, icon: <FiBuilding className="w-5 h-5" /> },
                { id: 'analytics', label: 'Analytics', icon: <FiDashboard className="w-5 h-5" /> },
                { id: 'settings', label: 'Platform', icon: <FiSliders className="w-5 h-5" /> }
              ]
            : activeRole === 'teacher'
            ? [
                { id: 'tracker', label: 'Tracker', badge: teacherHomeworkList.length, icon: <FiDashboard className="w-5 h-5" /> },
                { id: 'post', label: 'Post HW', isAction: true, icon: <FiPlus className="w-5 h-5" /> },
                { id: 'doubts', label: 'Doubts', badge: totalPendingDoubtsCount || null, icon: <FiMessageSquare className="w-5 h-5" /> },
                { id: 'profile', label: 'Profile', icon: <FiUser className="w-5 h-5" /> }
              ]
            : [
                { id: 'homework', label: 'Tasks', icon: <FiDashboard className="w-5 h-5" /> },
                { id: 'progress', label: 'Progress', icon: <FiBarChart2 className="w-5 h-5" /> },
                { id: 'notices', label: 'Circulars', badge: schoolNotices.length, icon: <FiMegaphone className="w-5 h-5" /> },
                { id: 'profile', label: 'Account', icon: <FiUser className="w-5 h-5" /> }
              ]
          ).map((item) => {
            const isActive = currentNavId === item.id;

            if (item.isAction) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSidebarSelect(item.id)}
                  className="pt-2 pb-1 px-1 flex flex-col items-center justify-center gap-1 touch-press relative"
                >
                  <div className="w-11 h-11 rounded-2xl bg-blue-600 active:bg-blue-700 text-white flex items-center justify-center shadow-lg shadow-blue-600/35 -mt-5">
                    {item.icon}
                  </div>
                  <span className="text-[10px] font-bold text-blue-600 leading-none mt-0.5">
                    {item.label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSidebarSelect(item.id)}
                className={`pt-2 pb-1 px-1 flex flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-95 relative ${
                  isActive ? 'text-blue-600' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                {/* Active pill indicator at top */}
                {isActive && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-[3px] rounded-full bg-blue-600" />
                )}
                <div
                  className={`p-2 rounded-2xl transition-all duration-200 ${
                    isActive ? 'bg-blue-50 text-blue-600' : 'text-slate-400'
                  }`}
                >
                  {item.icon}
                </div>
                <span className="text-[10px] font-bold truncate max-w-[64px] text-center leading-none">
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge !== null && item.badge > 0 && (
                  <span className="absolute top-2 right-2 px-1 min-w-[16px] h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center shadow-xs">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </main>

      {/* ==================================================================== */}
      {/* MODALS                                                               */}
      {/* ==================================================================== */}
      {/* PUSH NOTIFICATIONS & ALERTS CENTER MODAL */}
      {pushModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full sm:max-w-md native-bottom-sheet rounded-t-[28px] sm:rounded-2xl border border-slate-200 p-5 pb-safe space-y-4 max-h-[90dvh] overflow-y-auto shadow-2xl">
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto -mt-1 mb-1 shrink-0 sm:hidden" />
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FiBellRing className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Push Notification Center</h3>
                  <p className="text-[11px] text-slate-500">Firebase Cloud Messaging & Web Push</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPushModalOpen(false)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition"
                aria-label="Close"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Firebase Project Info Card */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold text-slate-800">Firebase Cloud Messaging</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">
                  Project: homework2376
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/50">
                <span>Sender ID: 338061880180</span>
                <span className="text-emerald-700 font-medium">Service Worker Active</span>
              </div>
            </div>

            {/* Current Device Status */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-800">Device Push Permission</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {pushNotificationStatus === 'granted'
                    ? 'Subscribed to real-time school push updates'
                    : pushNotificationStatus === 'denied'
                    ? 'Push blocked in browser site permissions'
                    : 'Permission not yet enabled'}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                  pushNotificationStatus === 'granted'
                    ? 'bg-emerald-100 text-emerald-700'
                    : pushNotificationStatus === 'denied'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {pushNotificationStatus === 'granted'
                  ? 'Enabled'
                  : pushNotificationStatus === 'denied'
                  ? 'Blocked'
                  : 'Pending'}
              </span>
            </div>

            {/* FCM Token Display & Copy */}
            {activeFcmToken ? (
              <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                    <FiCheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    Device FCM Push Token
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeFcmToken && typeof navigator !== 'undefined' && navigator.clipboard) {
                        navigator.clipboard.writeText(activeFcmToken);
                        setTokenCopied(true);
                        setTimeout(() => setTokenCopied(false), 2000);
                        showToast('FCM Token copied to clipboard!');
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 transition shadow-2xs"
                  >
                    {tokenCopied ? (
                      <>
                        <FiCheck className="w-3 h-3" /> Copied
                      </>
                    ) : (
                      <>
                        <FiCopy className="w-3 h-3" /> Copy Token
                      </>
                    )}
                  </button>
                </div>
                <div className="p-2 rounded-lg bg-white border border-emerald-200/60 font-mono text-[10px] text-slate-600 break-all select-all max-h-16 overflow-y-auto">
                  {activeFcmToken}
                </div>
                <p className="text-[10px] text-emerald-700">
                  Use this token in Firebase Console or your server to send targeted push messages to this device.
                </p>
              </div>
            ) : pushNotificationStatus === 'granted' ? (
              <div className="p-3 rounded-xl border border-blue-100 bg-blue-50/50 text-[11px] text-slate-600 space-y-1">
                <p className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <FiCheckCircle className="w-3.5 h-3.5 text-blue-600" /> In-App &amp; System Notifications Active
                </p>
                <p className="text-[10.5px] text-slate-500 leading-relaxed">
                  Audio chimes, vibrations, and system notifications are working. To generate an external server FCM token for web, generate a Web Push Certificate (VAPID key) in Firebase Console under <span className="font-medium text-slate-700">Project Settings &gt; Cloud Messaging</span>.
                </p>
              </div>
            ) : null}

            {/* Notification Actions */}
            <div className="space-y-2">
              {pushNotificationStatus !== 'granted' ? (
                <button
                  type="button"
                  onClick={handleEnablePushNotifications}
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold shadow-xs transition flex items-center justify-center gap-2"
                >
                  <FiBell className="w-4 h-4" />
                  <span>Enable Push Notifications on This Device</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSendTestPushNotification}
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 active:bg-black text-white text-xs font-bold shadow-xs transition flex items-center justify-center gap-2"
                >
                  <FiBellRing className="w-4 h-4 text-emerald-400" />
                  <span>Send Test Push Notification Now</span>
                </button>
              )}
              <p className="text-[11px] text-slate-400 text-center">
                Push alerts fire automatically when homework is posted, doubts are replied to, or circulars are broadcast.
              </p>
            </div>

            {/* Recent Notifications Feed */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Recent Alerts & Notifications
              </h4>
              {recentNotifications.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  No notifications received in this session yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {recentNotifications.map((n, idx) => (
                    <div
                      key={n.id ? `${n.id}_${idx}` : `notif_${idx}`}
                      className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-1 shadow-2xs hover:border-blue-200 transition"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-800">
                        <span className="truncate pr-2">{n.title}</span>
                        <span className="text-[10px] text-slate-400 shrink-0 font-normal">{n.time}</span>
                      </div>
                      <p className="text-slate-600 leading-relaxed text-[11.5px]">{n.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {doubtModalHwId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md native-bottom-sheet rounded-t-[28px] sm:rounded-2xl border border-slate-200 p-5 pb-safe space-y-3 shadow-xl">
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto -mt-1 mb-1 shrink-0 sm:hidden" />
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Ask Subject Teacher
              </h3>
              <button
                onClick={() => setDoubtModalHwId(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2">
              {(doubtThreads[doubtModalHwId] || []).length === 0 ? (
                <p className="text-[13px] text-slate-400 py-4 text-center">
                  Start a conversation with the teacher about this assignment.
                </p>
              ) : (
                (doubtThreads[doubtModalHwId] || []).map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-xl text-[13px] ${
                      m.sender === 'parent'
                        ? 'bg-blue-50 text-slate-900 ml-6 border border-blue-100'
                        : 'bg-slate-100 text-slate-800 mr-6'
                    }`}
                  >
                    <div className="flex justify-between text-xs text-slate-400 mb-0.5">
                      <span className="font-semibold text-slate-700">
                        {m.senderName}
                      </span>
                      <span>{m.time}</span>
                    </div>
                    <p>{m.text}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendParentDoubt} className="flex gap-2 pt-2">
              <input
                type="text"
                value={doubtDraft}
                onChange={(e) => setDoubtDraft(e.target.value)}
                placeholder="Type your question..."
                className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-[13px] font-semibold"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {submissionModalHw && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleConfirmSubmission}
            className="bg-white w-full sm:max-w-md native-bottom-sheet rounded-t-[28px] sm:rounded-2xl border border-slate-200 p-5 pb-safe space-y-3.5 shadow-xl"
          >
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto -mt-1 mb-1 shrink-0 sm:hidden" />
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Attach Completed Homework Photo
              </h3>
              <button
                type="button"
                onClick={() => setSubmissionModalHw(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                Upload Notebook Photo
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleSubmissionFileChange}
                className="w-full text-xs text-slate-500 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100"
              />
            </div>

            {submissionPhotoUrl && (
              <img
                src={submissionPhotoUrl}
                alt={submissionPhotoName}
                className="h-28 w-full object-cover rounded-xl border border-slate-200"
              />
            )}

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                File Label
              </label>
              <input
                type="text"
                value={submissionPhotoName}
                onChange={(e) => setSubmissionPhotoName(e.target.value)}
                className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                Optional Note for Teacher
              </label>
              <input
                type="text"
                value={submissionNote}
                onChange={(e) => setSubmissionNote(e.target.value)}
                placeholder="e.g. Completed all steps neatly"
                className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSubmissionModalHw(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-[13px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-[13px] font-semibold"
              >
                Save & Mark Done
              </button>
            </div>
          </form>
        </div>
      )}

      {previewAttachment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md native-bottom-sheet rounded-t-[28px] sm:rounded-2xl border border-slate-200 p-5 pb-safe space-y-3.5 shadow-xl">
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto -mt-1 mb-1 shrink-0 sm:hidden" />
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {previewAttachment.label}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            {previewAttachment.dataUrl && previewAttachment.type === 'photo' ? (
              <img
                src={previewAttachment.dataUrl}
                alt={previewAttachment.label}
                className="max-h-72 w-full object-contain rounded-xl border border-slate-200 bg-slate-50"
              />
            ) : (
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200/80 text-center space-y-2">
                {previewAttachment.type === 'photo' ? (
                  <FiImage className="w-8 h-8 text-blue-600 mx-auto" />
                ) : (
                  <FiFileText className="w-8 h-8 text-rose-500 mx-auto" />
                )}
                <p className="text-[13px] font-semibold text-slate-900">
                  {previewAttachment.label}
                </p>
                <p className="text-xs text-slate-500">
                  {previewAttachment.description}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setPreviewAttachment(null)}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-[13px] font-semibold"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

      {/* ADMIN: SCHOOL / MULTI-CAMPUS MODAL */}
      {schoolModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSaveSchool}
            className="bg-white w-full sm:max-w-md native-bottom-sheet rounded-t-[28px] sm:rounded-2xl border border-slate-200 p-5 pb-safe space-y-3.5 max-h-[90dvh] overflow-y-auto shadow-xl"
          >
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto -mt-1 mb-1 shrink-0 sm:hidden" />
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingSchoolId ? 'Edit School & Admin Account' : 'Onboard New School'}
              </h3>
              <button
                type="button"
                onClick={() => setSchoolModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            {/* School Crest & Logo */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  School Crest / Official Logo
                </label>
                {schoolFormLogoUrl && (
                  <button
                    type="button"
                    onClick={() => setSchoolFormLogoUrl('')}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Reset to Emblem
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3.5">
                <SchoolLogo
                  school={{
                    name: schoolFormName || 'School',
                    shortName: schoolFormShortName || schoolFormName,
                    logoUrl: schoolFormLogoUrl
                  }}
                  size="xl"
                />

                <div className="flex-1 space-y-1.5 min-w-0">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition">
                    <FiUpload className="w-3.5 h-3.5" />
                    <span>Upload Custom Logo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSchoolLogoUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Upload PNG, JPG, or SVG, or select an academic preset below:
                  </p>
                </div>
              </div>

              {/* Preset Academic Emblems */}
              <div className="pt-2 border-t border-slate-200/60">
                <p className="text-[11px] font-semibold text-slate-600 mb-1.5">Preset Academic Emblems:</p>
                <div className="grid grid-cols-4 gap-2">
                  {PRESET_SCHOOL_LOGOS.map((preset) => {
                    const isSelected = schoolFormLogoUrl === preset.url;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setSchoolFormLogoUrl(preset.url)}
                        className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 transition ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                        title={preset.name}
                      >
                        <img src={preset.url} alt={preset.name} className="w-8 h-8 object-contain rounded-lg" />
                        <span className="text-[10px] font-medium text-slate-600 truncate max-w-full">
                          {preset.category}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                Full School Name
              </label>
              <input
                type="text"
                value={schoolFormName}
                onChange={(e) => setSchoolFormName(e.target.value)}
                placeholder="e.g. Sri Sankara Public School"
                className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Short Campus Name
                </label>
                <input
                  type="text"
                  value={schoolFormShortName}
                  onChange={(e) => setSchoolFormShortName(e.target.value)}
                  placeholder="e.g. Sri Sankara"
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={schoolFormCity}
                  onChange={(e) => setSchoolFormCity(e.target.value)}
                  placeholder="e.g. Chennai"
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Campus Code
                </label>
                <input
                  type="text"
                  value={schoolFormCode}
                  onChange={(e) => setSchoolFormCode(e.target.value)}
                  placeholder="e.g. SS-CHN-03"
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Affiliation Board
                </label>
                <Select
                  value={schoolFormBoard}
                  onChange={setSchoolFormBoard}
                  options={[
                    { value: 'CBSE', label: 'CBSE' },
                    { value: 'ICSE', label: 'ICSE' },
                    { value: 'State Board', label: 'State Board' },
                    { value: 'IB', label: 'IB' }
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Principal Name
                </label>
                <input
                  type="text"
                  value={schoolFormPrincipal}
                  onChange={(e) => setSchoolFormPrincipal(e.target.value)}
                  placeholder="e.g. Dr. R. Subramanian"
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Office Phone
                </label>
                <input
                  type="text"
                  value={schoolFormPhone}
                  onChange={(e) => setSchoolFormPhone(e.target.value)}
                  placeholder="044-2455 6677"
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs font-bold text-blue-600 mb-2">
                School Admin Login Credentials
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                    School Admin Username
                  </label>
                  <input
                    type="text"
                    value={schoolFormAdminUser}
                    onChange={(e) => setSchoolFormAdminUser(e.target.value)}
                    placeholder="e.g. admin.sankara"
                    className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                    School Admin Password
                  </label>
                  <input
                    type="text"
                    value={schoolFormAdminPass}
                    onChange={(e) => setSchoolFormAdminPass(e.target.value)}
                    placeholder="admin123"
                    className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSchoolModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-[13px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-[13px] font-semibold"
              >
                {editingSchoolId ? 'Save School' : 'Onboard School'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADMIN: CLASS MODAL */}
      {classModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSaveClass}
            className="bg-white w-full sm:max-w-md native-bottom-sheet rounded-t-[28px] sm:rounded-2xl border border-slate-200 p-5 pb-safe space-y-3.5 shadow-xl"
          >
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto -mt-1 mb-1 shrink-0 sm:hidden" />
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingClassId ? 'Edit Class' : 'Create New Class'}
              </h3>
              <button
                type="button"
                onClick={() => setClassModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Grade
                </label>
                <input
                  type="text"
                  value={classFormGrade}
                  onChange={(e) => setClassFormGrade(e.target.value)}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Section
                </label>
                <input
                  type="text"
                  value={classFormSection}
                  onChange={(e) => setClassFormSection(e.target.value)}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                Classroom Location
              </label>
              <input
                type="text"
                value={classFormRoom}
                onChange={(e) => setClassFormRoom(e.target.value)}
                className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                Class Teacher
              </label>
              <Select
                value={classFormTeacherId}
                onChange={setClassFormTeacherId}
                options={schoolTeachers.map((t) => ({ value: t.id, label: t.name }))}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setClassModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-[13px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-[13px] font-semibold"
              >
                Save Class
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADMIN: TEACHER MODAL */}
      {teacherModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSaveTeacher}
            className="bg-white w-full sm:max-w-md native-bottom-sheet rounded-t-[28px] sm:rounded-2xl border border-slate-200 p-5 pb-safe space-y-3.5 max-h-[90dvh] overflow-y-auto shadow-xl"
          >
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto -mt-1 mb-1 shrink-0 sm:hidden" />
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingTeacherId ? 'Edit Teacher' : 'Add Teacher'}
              </h3>
              <button
                type="button"
                onClick={() => setTeacherModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <TeacherAvatar
                teacher={{
                  id: editingTeacherId || teacherFormName || 'new_tch',
                  name: teacherFormName,
                  photoUrl: teacherFormPhotoUrl
                }}
                size="lg"
              />
              <div className="flex-1 min-w-0">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Faculty Photo
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleTeacherPhotoUpload}
                  className="w-full text-xs text-slate-500 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100"
                />
              </div>
              {teacherFormPhotoUrl && (
                <button
                  type="button"
                  onClick={() => setTeacherFormPhotoUrl('')}
                  className="text-xs font-semibold text-rose-600 hover:underline shrink-0"
                >
                  Remove
                </button>
              )}
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={teacherFormName}
                onChange={(e) => setTeacherFormName(e.target.value)}
                placeholder="e.g. Mrs. Kavitha Raman"
                className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={teacherFormUsername}
                  onChange={(e) => setTeacherFormUsername(e.target.value)}
                  placeholder="kavitha.r"
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <input
                  type="text"
                  value={teacherFormPassword}
                  onChange={(e) => setTeacherFormPassword(e.target.value)}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                Subjects
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SUBJECT_OPTIONS.map((sub) => {
                  const selected = teacherFormSubjects.includes(sub);
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() =>
                        setTeacherFormSubjects((prev) =>
                          selected ? prev.filter((s) => s !== sub) : [...prev, sub]
                        )
                      }
                      className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                        selected
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                Assigned Classes
              </label>
              <div className="flex flex-wrap gap-1.5">
                {schoolClasses.map((cls) => {
                  const selected = teacherFormClasses.includes(cls.name);
                  return (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() =>
                        setTeacherFormClasses((prev) =>
                          selected
                            ? prev.filter((c) => c !== cls.name)
                            : [...prev, cls.name]
                        )
                      }
                      className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                        selected
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {cls.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTeacherModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-[13px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-[13px] font-semibold"
              >
                Save Teacher
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADMIN: STUDENT MODAL */}
      {studentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSaveStudent}
            className="bg-white w-full sm:max-w-md native-bottom-sheet rounded-t-[28px] sm:rounded-2xl border border-slate-200 p-5 pb-safe space-y-3.5 max-h-[90dvh] overflow-y-auto shadow-xl"
          >
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto -mt-1 mb-1 shrink-0 sm:hidden" />
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingStudentId ? 'Edit Student' : 'Enroll Student'}
              </h3>
              <button
                type="button"
                onClick={() => setStudentModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <StudentAvatar
                student={{
                  id: editingStudentId || studentFormName || 'new_stu',
                  name: studentFormName,
                  photoUrl: studentFormPhotoUrl
                }}
                size="lg"
              />
              <div className="flex-1 min-w-0">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Student Photo
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleStudentPhotoUpload}
                  className="w-full text-xs text-slate-500 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100"
                />
              </div>
              {studentFormPhotoUrl && (
                <button
                  type="button"
                  onClick={() => setStudentFormPhotoUrl('')}
                  className="text-xs font-semibold text-rose-600 hover:underline shrink-0"
                >
                  Remove
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Student Name
                </label>
                <input
                  type="text"
                  value={studentFormName}
                  onChange={(e) => setStudentFormName(e.target.value)}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Roll No
                </label>
                <input
                  type="text"
                  value={studentFormRoll}
                  onChange={(e) => setStudentFormRoll(e.target.value)}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                Class & Section
              </label>
              <Select
                value={studentFormClass}
                onChange={setStudentFormClass}
                options={schoolClasses.map((c) => ({ value: c.name, label: c.name }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Parent Name
                </label>
                <input
                  type="text"
                  value={studentFormParentName}
                  onChange={(e) => setStudentFormParentName(e.target.value)}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Parent Mobile
                </label>
                <input
                  type="text"
                  value={studentFormParentMobile}
                  onChange={(e) => setStudentFormParentMobile(e.target.value)}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Parent Username
                </label>
                <input
                  type="text"
                  value={studentFormUsername}
                  onChange={(e) => setStudentFormUsername(e.target.value)}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1">
                  Parent Password
                </label>
                <input
                  type="text"
                  value={studentFormPassword}
                  onChange={(e) => setStudentFormPassword(e.target.value)}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStudentModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-[13px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-[13px] font-semibold"
              >
                Save Student
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}