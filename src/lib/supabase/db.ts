import { supabase, isSupabaseConfigured } from './client';

// ============================================================================
// DATA CONVERSION UTILITIES (Postgres snake_case <-> App camelCase)
// ============================================================================

export function mapSchoolFromDb(row: any) {
  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name || row.name,
    city: row.city || '',
    code: row.code || '',
    board: row.board || 'CBSE',
    principal: row.principal || '',
    phone: row.phone || '',
    academicYear: row.academic_year || '2026–2027',
    adminUsername: row.admin_username || 'admin',
    adminPassword: row.admin_password || 'admin123',
    status: row.status || 'Active',
    logoUrl: row.logo_url || ''
  };
}

export function mapSchoolToDb(school: any) {
  return {
    id: school.id,
    name: school.name,
    short_name: school.shortName,
    city: school.city,
    code: school.code,
    board: school.board,
    principal: school.principal,
    phone: school.phone,
    academic_year: school.academicYear,
    admin_username: school.adminUsername,
    admin_password: school.adminPassword,
    status: school.status,
    logo_url: school.logoUrl || null
  };
}

export function mapClassFromDb(row: any) {
  return {
    id: row.id,
    schoolId: row.school_id,
    name: row.name,
    grade: row.grade,
    section: row.section,
    room: row.room || '',
    classTeacherId: row.class_teacher_id || null
  };
}

export function mapClassToDb(cls: any) {
  return {
    id: cls.id,
    school_id: cls.schoolId,
    name: cls.name,
    grade: cls.grade,
    section: cls.section,
    room: cls.room,
    class_teacher_id: cls.classTeacherId
  };
}

export function mapTeacherFromDb(row: any) {
  return {
    id: row.id,
    schoolId: row.school_id,
    name: row.name,
    email: row.email || '',
    mobile: row.mobile || '',
    username: row.username || '',
    password: row.password || '',
    subjects: row.subjects || [],
    assignedClasses: row.assigned_classes || [],
    isClassTeacherFor: row.is_class_teacher_for || null
  };
}

export function mapTeacherToDb(teacher: any) {
  return {
    id: teacher.id,
    school_id: teacher.schoolId,
    name: teacher.name,
    email: teacher.email,
    mobile: teacher.mobile,
    username: teacher.username,
    password: teacher.password,
    subjects: teacher.subjects || [],
    assigned_classes: teacher.assignedClasses || [],
    is_class_teacher_for: teacher.isClassTeacherFor || null
  };
}

export function mapStudentFromDb(row: any) {
  return {
    id: row.id,
    schoolId: row.school_id,
    name: row.name,
    rollNo: row.roll_no || '',
    classSection: row.class_section,
    parentName: row.parent_name || '',
    parentMobile: row.parent_mobile || '',
    parentUsername: row.parent_username || '',
    parentPassword: row.parent_password || ''
  };
}

export function mapStudentToDb(student: any) {
  return {
    id: student.id,
    school_id: student.schoolId,
    name: student.name,
    roll_no: student.rollNo,
    class_section: student.classSection,
    parent_name: student.parentName,
    parent_mobile: student.parentMobile,
    parent_username: student.parentUsername,
    parent_password: student.parentPassword
  };
}

export function mapHomeworkFromDb(row: any) {
  return {
    id: row.id,
    schoolId: row.school_id,
    classSection: row.class_section,
    subject: row.subject,
    title: row.title,
    instructions: row.instructions || '',
    dueDate: row.due_date || '',
    timeframe: row.timeframe || 'Today',
    teacher: row.teacher || '',
    teacherId: row.teacher_id || '',
    allowDoubts: row.allow_doubts ?? true,
    attachment: row.attachment || null,
    voiceNoteDuration: row.voice_note_duration || null,
    viewedByParents: row.viewed_by_parents || [],
    completedByStudents: row.completed_by_students || [],
    submissions: row.submissions || {},
    studentProgress: row.student_progress || {},
    translations: row.translations || {}
  };
}

export function mapHomeworkToDb(hw: any) {
  return {
    id: hw.id,
    school_id: hw.schoolId,
    class_section: hw.classSection,
    subject: hw.subject,
    title: hw.title,
    instructions: hw.instructions,
    due_date: hw.dueDate,
    timeframe: hw.timeframe,
    teacher: hw.teacher,
    teacher_id: hw.teacherId,
    allow_doubts: hw.allowDoubts,
    attachment: hw.attachment,
    voice_note_duration: hw.voiceNoteDuration,
    viewed_by_parents: hw.viewedByParents || [],
    completed_by_students: hw.completedByStudents || [],
    submissions: hw.submissions || {},
    student_progress: hw.studentProgress || {},
    translations: hw.translations || {}
  };
}

export function mapNoticeFromDb(row: any) {
  return {
    id: row.id,
    schoolId: row.school_id,
    title: row.title,
    category: row.category || 'General',
    audience: row.audience || 'All Classes',
    date: row.date || '',
    body: row.body || '',
    acknowledgedBy: row.acknowledged_by || []
  };
}

export function mapNoticeToDb(notice: any) {
  return {
    id: notice.id,
    school_id: notice.schoolId,
    title: notice.title,
    category: notice.category,
    audience: notice.audience,
    date: notice.date,
    body: notice.body,
    acknowledged_by: notice.acknowledgedBy || []
  };
}

export function mapTemplateFromDb(row: any) {
  return {
    id: row.id,
    label: row.label || '',
    subject: row.subject || '',
    title: row.title || '',
    instructions: row.instructions || ''
  };
}

export function mapTemplateToDb(tpl: any) {
  return {
    id: tpl.id,
    label: tpl.label,
    subject: tpl.subject,
    title: tpl.title,
    instructions: tpl.instructions
  };
}

// ============================================================================
// DATABASE OPERATIONS
// ============================================================================

export async function fetchEverythingFromDb() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    const [
      schoolsRes,
      classesRes,
      teachersRes,
      studentsRes,
      homeworkRes,
      noticesRes,
      templatesRes,
      doubtMsgsRes,
      settingsRes
    ] = await Promise.all([
      supabase.from('schools').select('*').order('created_at', { ascending: true }),
      supabase.from('classes').select('*').order('name', { ascending: true }),
      supabase.from('teachers').select('*').order('name', { ascending: true }),
      supabase.from('students').select('*').order('roll_no', { ascending: true }),
      supabase.from('homework').select('*').order('created_at', { ascending: false }),
      supabase.from('notices').select('*').order('created_at', { ascending: false }),
      supabase.from('templates').select('*').order('created_at', { ascending: true }),
      supabase.from('doubt_messages').select('*').order('created_at', { ascending: true }),
      supabase.from('school_settings').select('*').limit(1)
    ]);

    // Check for critical table errors
    if (schoolsRes.error) throw schoolsRes.error;

    // Group doubt messages by homework_id
    const doubtThreads: Record<string, any[]> = {};
    (doubtMsgsRes.data || []).forEach((row: any) => {
      if (!doubtThreads[row.homework_id]) {
        doubtThreads[row.homework_id] = [];
      }
      doubtThreads[row.homework_id].push({
        id: row.id,
        sender: row.sender,
        senderName: row.sender_name,
        text: row.text,
        time: row.time
      });
    });

    let schoolSettings = null;
    if (settingsRes.data && settingsRes.data.length > 0) {
      const s = settingsRes.data[0];
      schoolSettings = {
        schoolName: s.school_name,
        city: s.city,
        autoTranslateEnabled: s.auto_translate_enabled,
        doubtHoursLabel: s.doubt_hours_label,
        whatsappDigestEnabled: s.whatsapp_digest_enabled
      };
    }

    return {
      schools: (schoolsRes.data || []).map(mapSchoolFromDb),
      classes: (classesRes.data || []).map(mapClassFromDb),
      teachers: (teachersRes.data || []).map(mapTeacherFromDb),
      students: (studentsRes.data || []).map(mapStudentFromDb),
      homeworkList: (homeworkRes.data || []).map(mapHomeworkFromDb),
      notices: (noticesRes.data || []).map(mapNoticeFromDb),
      templates: (templatesRes.data || []).map(mapTemplateFromDb),
      doubtThreads,
      schoolSettings
    };
  } catch (err) {
    console.warn('[Supabase DB] Failed to fetch data:', err);
    return null;
  }
}

// Homework operations
export async function dbCreateHomework(hw: any) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('homework').upsert(mapHomeworkToDb(hw));
  if (error) console.error('[Supabase DB] Error creating homework:', error);
  return !error;
}

export async function dbUpdateHomework(id: string, updates: any) {
  if (!isSupabaseConfigured()) return false;
  const dbUpdates: any = {};
  if (updates.completedByStudents !== undefined) dbUpdates.completed_by_students = updates.completedByStudents;
  if (updates.viewedByParents !== undefined) dbUpdates.viewed_by_parents = updates.viewedByParents;
  if (updates.submissions !== undefined) dbUpdates.submissions = updates.submissions;
  if (updates.studentProgress !== undefined) dbUpdates.student_progress = updates.studentProgress;
  if (updates.translations !== undefined) dbUpdates.translations = updates.translations;
  if (updates.title !== undefined) dbUpdates.title = updates.title;
  if (updates.instructions !== undefined) dbUpdates.instructions = updates.instructions;
  if (updates.dueDate !== undefined) dbUpdates.due_date = updates.dueDate;

  const { error } = await supabase.from('homework').update(dbUpdates).eq('id', id);
  if (error) console.error('[Supabase DB] Error updating homework:', error);
  return !error;
}

export async function dbDeleteHomework(id: string) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('homework').delete().eq('id', id);
  if (error) console.error('[Supabase DB] Error deleting homework:', error);
  return !error;
}

// Doubt message operations
export async function dbAddDoubtMessage(hwId: string, msg: any) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('doubt_messages').insert({
    id: msg.id,
    homework_id: hwId,
    sender: msg.sender,
    sender_name: msg.senderName,
    text: msg.text,
    time: msg.time
  });
  if (error) console.error('[Supabase DB] Error adding doubt message:', error);
  return !error;
}

// Notices operations
export async function dbCreateNotice(notice: any) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('notices').upsert(mapNoticeToDb(notice));
  if (error) console.error('[Supabase DB] Error creating notice:', error);
  return !error;
}

export async function dbUpdateNotice(id: string, updates: any) {
  if (!isSupabaseConfigured()) return false;
  const dbUpdates: any = {};
  if (updates.acknowledgedBy !== undefined) dbUpdates.acknowledged_by = updates.acknowledgedBy;
  if (updates.title !== undefined) dbUpdates.title = updates.title;
  if (updates.body !== undefined) dbUpdates.body = updates.body;

  const { error } = await supabase.from('notices').update(dbUpdates).eq('id', id);
  if (error) console.error('[Supabase DB] Error updating notice:', error);
  return !error;
}

export async function dbDeleteNotice(id: string) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('notices').delete().eq('id', id);
  if (error) console.error('[Supabase DB] Error deleting notice:', error);
  return !error;
}

// Student operations
export async function dbCreateStudent(student: any) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('students').upsert(mapStudentToDb(student));
  if (error) console.error('[Supabase DB] Error saving student:', error);
  return !error;
}

export async function dbDeleteStudent(id: string) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('students').delete().eq('id', id);
  if (error) console.error('[Supabase DB] Error deleting student:', error);
  return !error;
}

// Teacher operations
export async function dbCreateTeacher(teacher: any) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('teachers').upsert(mapTeacherToDb(teacher));
  if (error) console.error('[Supabase DB] Error saving teacher:', error);
  return !error;
}

export async function dbDeleteTeacher(id: string) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('teachers').delete().eq('id', id);
  if (error) console.error('[Supabase DB] Error deleting teacher:', error);
  return !error;
}

// Class operations
export async function dbCreateClass(cls: any) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('classes').upsert(mapClassToDb(cls));
  if (error) console.error('[Supabase DB] Error saving class:', error);
  return !error;
}

export async function dbDeleteClass(id: string) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('classes').delete().eq('id', id);
  if (error) console.error('[Supabase DB] Error deleting class:', error);
  return !error;
}

// School operations
export async function dbCreateSchool(school: any) {
  if (!isSupabaseConfigured()) return false;
  const payload = mapSchoolToDb(school);
  const { error } = await supabase.from('schools').upsert(payload);
  if (error) {
    if (error.code === '42703' || error.message?.includes('logo_url')) {
      const { logo_url: _omittedLogo, ...fallbackPayload } = payload;
      const fallbackRes = await supabase.from('schools').upsert(fallbackPayload);
      if (fallbackRes.error) {
        console.error('[Supabase DB] Error saving school fallback:', fallbackRes.error);
        return false;
      }
      return true;
    }
    console.error('[Supabase DB] Error saving school:', error);
    return false;
  }
  return true;
}

export async function dbDeleteSchool(id: string) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('schools').delete().eq('id', id);
  if (error) console.error('[Supabase DB] Error deleting school:', error);
  return !error;
}

// Template operations
export async function dbCreateTemplate(tpl: any) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('templates').upsert(mapTemplateToDb(tpl));
  if (error) console.error('[Supabase DB] Error saving template:', error);
  return !error;
}

// School Settings
export async function dbSaveSchoolSettings(settings: any) {
  if (!isSupabaseConfigured()) return false;
  const { error } = await supabase.from('school_settings').upsert({
    id: 'default',
    school_name: settings.schoolName,
    city: settings.city,
    auto_translate_enabled: settings.autoTranslateEnabled,
    doubt_hours_label: settings.doubtHoursLabel,
    whatsapp_digest_enabled: settings.whatsappDigestEnabled,
    updated_at: new Date().toISOString()
  });
  if (error) console.error('[Supabase DB] Error saving settings:', error);
  return !error;
}
