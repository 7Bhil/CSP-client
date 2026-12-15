import { ApiClientError, getAuthToken, type RequestOptions } from './client';
import { createInitialMockStore, type MockStore, type MockUserRecord } from './mockData';
import type {
  AcademicYear,
  AcademicYearInput,
  ActivityLogEntry,
  Announcement,
  Assessment,
  AssessmentDetail,
  AssessmentInput,
  AssessmentUpdate,
  AttendanceRecord,
  ChangePasswordRequest,
  ChildGrades,
  ChildSummary,
  Classroom,
  ClassroomInput,
  ClassroomRef,
  ClassroomSubjectsInput,
  CloneStructureRequest,
  DashboardAdmin,
  DeactivateRequest,
  Enrollment,
  EnrollmentInput,
  EnrollmentUpdate,
  GradeRow,
  GradesBulkRequest,
  GuardiansInput,
  ImportReport,
  LoginRequest,
  Period,
  PeriodInput,
  PromotionApplyRequest,
  PromotionApplyResult,
  PromotionPreview,
  ReopenRequest,
  Role,
  School,
  Student,
  StudentDetail,
  StudentInput,
  SubjectInput,
  TeachingAssignment,
  TeachingAssignmentInput,
  TeachingOverview,
  User,
  UserInput,
  UserUpdate,
  VersionRequest,
} from './types';

let store: MockStore = createInitialMockStore();

export function resetMockStore(): void {
  store = createInitialMockStore();
}

function nextId(): number {
  store.nextId += 1;
  return store.nextId;
}

function stripPassword(user: MockUserRecord): User {
  const { password: _password, ...clean } = user;
  return clean;
}

function normalizeLogin(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  return trimmed.replace(/[\s.-]/g, '');
}

function getCurrentUser(allowMustChange = false): MockUserRecord {
  const token = getAuthToken();
  if (!token || !token.startsWith('mock|')) {
    throw new ApiClientError(401, 'UNAUTHENTICATED', 'Votre session a expiré. Veuillez vous reconnecter.');
  }
  const userId = Number(token.split('|')[1]);
  const user = store.users.find((u) => u.id === userId);
  if (!user || user.status === 'suspended') {
    throw new ApiClientError(401, 'UNAUTHENTICATED', 'Votre session a expiré. Veuillez vous reconnecter.');
  }
  if (user.must_change_password && !allowMustChange) {
    throw new ApiClientError(
      403,
      'MUST_CHANGE_PASSWORD',
      'Vous devez modifier votre mot de passe temporaire avant de continuer.',
      { reason: 'MUST_CHANGE_PASSWORD' },
    );
  }
  return user;
}

function assertRole(user: MockUserRecord, allowed: Role[]): void {
  if (!allowed.includes(user.role)) {
    throw new ApiClientError(403, 'FORBIDDEN', 'Vous n’avez pas accès à cette ressource.');
  }
}

function getActiveYear(): AcademicYear {
  const active = store.academicYears.find((y) => y.status === 'active') ?? store.academicYears[0];
  if (!active) {
    throw new ApiClientError(409, 'YEAR_NOT_ACTIVE', 'Aucune année scolaire active.');
  }
  return active;
}

function findPeriod(periodId: number): Period {
  for (const year of store.academicYears) {
    const found = year.periods.find((p) => p.id === periodId);
    if (found) return found;
  }
  throw new ApiClientError(404, 'NOT_FOUND', 'Trimestre introuvable.');
}

function buildClassroomRef(classroomId: number): ClassroomRef {
  const cr = store.classrooms.find((c) => c.id === classroomId);
  if (!cr) throw new ApiClientError(404, 'NOT_FOUND', 'Classe introuvable.');
  const level = store.levels.find((l) => l.id === cr.level_id) ?? store.levels[0]!;
  return {
    id: cr.id,
    name: cr.name,
    academic_year_id: cr.academic_year_id,
    level,
  };
}

function buildClassroom(classroomId: number): Classroom {
  const cr = store.classrooms.find((c) => c.id === classroomId);
  if (!cr) throw new ApiClientError(404, 'NOT_FOUND', 'Classe introuvable.');
  const studentsCount = store.enrollments.filter(
    (e) => e.classroom_id === cr.id && e.status === 'active',
  ).length;
  return {
    ...buildClassroomRef(cr.id),
    students_count: studentsCount,
    subjects: cr.subjects
      .map((s) => {
        const subject = store.subjects.find((sub) => sub.id === s.subject_id);
        return subject ? { subject, coefficient: s.coefficient } : null;
      })
      .filter((x): x is { subject: (typeof store.subjects)[number]; coefficient: number } => x !== null),
  };
}

function buildEnrollment(enrollmentId: number): Enrollment {
  const e = store.enrollments.find((en) => en.id === enrollmentId);
  if (!e) throw new ApiClientError(404, 'NOT_FOUND', 'Inscription introuvable.');
  const year = store.academicYears.find((y) => y.id === e.academic_year_id);
  return {
    id: e.id,
    student_id: e.student_id,
    academic_year: { id: e.academic_year_id, label: year?.label ?? '—' },
    classroom: buildClassroomRef(e.classroom_id),
    status: e.status,
    outcome: e.outcome,
    inactive_reason: e.inactive_reason,
    status_changed_at: e.status_changed_at,
  };
}

function buildStudent(studentId: number): Student {
  const st = store.students.find((s) => s.id === studentId);
  if (!st) throw new ApiClientError(404, 'NOT_FOUND', 'Élève introuvable.');
  const activeYear = getActiveYear();
  const currentEnr = store.enrollments.find(
    (e) => e.student_id === st.id && e.academic_year_id === activeYear.id,
  );
  const status: Student['status'] = !currentEnr
    ? 'former'
    : currentEnr.status === 'active'
      ? 'active'
      : 'inactive';
  return {
    ...st,
    status,
    current_enrollment: currentEnr ? buildEnrollment(currentEnr.id) : null,
  };
}

function buildStudentDetail(studentId: number): StudentDetail {
  const base = buildStudent(studentId);
  const guardians = store.guardians
    .filter((g) => g.student_id === studentId)
    .map((g) => {
      const u = store.users.find((usr) => usr.id === g.user_id);
      if (!u) return null;
      return {
        user: {
          id: u.id,
          first_name: u.first_name,
          last_name: u.last_name,
          phone: u.phone,
          email: u.email,
        },
        relationship: g.relationship,
      };
    })
    .filter((x): x is StudentDetail['guardians'][number] => x !== null);

  const enrollments = store.enrollments
    .filter((e) => e.student_id === studentId)
    .map((e) => buildEnrollment(e.id));

  return { ...base, guardians, enrollments };
}

function buildAssessment(assessmentId: number): Assessment {
  const a = store.assessments.find((item) => item.id === assessmentId);
  if (!a) throw new ApiClientError(404, 'NOT_FOUND', 'Évaluation introuvable.');
  const classroom = store.classrooms.find((c) => c.id === a.classroom_id)!;
  const subject = store.subjects.find((s) => s.id === a.subject_id)!;
  const period = findPeriod(a.period_id);
  const teacher = store.users.find((u) => u.id === a.teacher_id)!;

  const activeEnrollments = store.enrollments.filter(
    (e) => e.classroom_id === a.classroom_id && e.status === 'active',
  );
  const filled = activeEnrollments.filter((enr) => {
    const g = store.grades.find((gr) => gr.assessment_id === a.id && gr.enrollment_id === enr.id);
    return g && (g.value !== null || g.is_absent);
  }).length;

  return {
    id: a.id,
    classroom: { id: classroom.id, name: classroom.name },
    subject,
    period: { id: period.id, name: period.name, order: period.order },
    teacher: { id: teacher.id, first_name: teacher.first_name, last_name: teacher.last_name },
    type: a.type,
    title: a.title,
    date: a.date,
    status: a.status,
    submitted_at: a.submitted_at,
    confirmed_at: a.confirmed_at,
    version: a.version,
    progress: { filled, expected: activeEnrollments.length },
  };
}

function buildAssessmentDetail(assessmentId: number): AssessmentDetail {
  const base = buildAssessment(assessmentId);
  const a = store.assessments.find((item) => item.id === assessmentId)!;

  const classEnrollments = store.enrollments.filter((e) => e.classroom_id === a.classroom_id);
  const rows: GradeRow[] = [];

  for (const enr of classEnrollments) {
    const existingGrade = store.grades.find(
      (g) => g.assessment_id === a.id && g.enrollment_id === enr.id,
    );
    if (enr.status !== 'active' && !existingGrade) continue;
    const st = store.students.find((s) => s.id === enr.student_id);
    if (!st) continue;
    rows.push({
      enrollment_id: enr.id,
      student: {
        id: st.id,
        first_name: st.first_name,
        last_name: st.last_name,
        matricule: st.matricule,
        photo_url: st.photo_url,
      },
      enrollment_status: enr.status,
      grade: existingGrade
        ? {
            value: existingGrade.value,
            is_absent: existingGrade.is_absent,
            comment: existingGrade.comment,
            needs_review: existingGrade.needs_review,
          }
        : null,
    });
  }

  rows.sort((r1, r2) => r1.student.last_name.localeCompare(r2.student.last_name, 'fr'));
  return { ...base, rows };
}

function logActivity(actor: MockUserRecord, action: string, target: string, details: string): void {
  store.activityLogs.unshift({
    id: nextId(),
    actor_name: `${actor.first_name} ${actor.last_name}`,
    actor_role: actor.role,
    action,
    target,
    details,
    created_at: new Date().toISOString(),
  });
}

function paginate<T>(items: T[], query?: RequestOptions['query']) {
  const page = Math.max(1, Number(query?.page ?? 1));
  const perPage = Math.min(100, Math.max(1, Number(query?.per_page ?? 20)));
  const total = items.length;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const start = (page - 1) * perPage;
  return {
    data: items.slice(start, start + perPage),
    meta: { page, per_page: perPage, total, last_page: lastPage },
  };
}

function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let out = 'Csp-';
  for (let i = 0; i < 8; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function handleMockRequest<T>(
  method: string,
  rawPath: string,
  options: RequestOptions = {},
): Promise<T> {
  const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const query = options.query ?? {};
  const body = options.body;

  // Petit délai réaliste pour tester les états Loading (squelettes)
  await new Promise((resolve) => setTimeout(resolve, 120));

  // ---------- PUBLIC ----------
  if (method === 'GET' && path === '/public/school') {
    return { data: { ...store.school } } as T;
  }

  // ---------- AUTH ----------
  if (method === 'POST' && path === '/auth/login') {
    const req = body as LoginRequest;
    const normalized = normalizeLogin(req.login ?? '');
    const user = store.users.find(
      (u) =>
        normalizeLogin(u.login) === normalized ||
        normalizeLogin(u.last_name) === normalized ||
        (u.email && normalizeLogin(u.email) === normalized) ||
        (u.phone && normalizeLogin(u.phone) === normalized),
    );
    if (!user || user.password !== req.password) {
      throw new ApiClientError(401, 'INVALID_CREDENTIALS', 'Identifiant ou mot de passe incorrect.');
    }
    if (user.status === 'suspended') {
      throw new ApiClientError(
        403,
        'ACCOUNT_SUSPENDED',
        'Votre compte est suspendu. Contactez l’administration.',
      );
    }
    return {
      data: {
        token: `mock|${user.id}|${Date.now()}`,
        token_type: 'Bearer',
        user: stripPassword(user),
      },
    } as T;
  }

  if (method === 'POST' && (path === '/auth/logout' || path === '/auth/logout-all')) {
    getCurrentUser(true);
    return undefined as T;
  }

  if (method === 'GET' && path === '/auth/me') {
    const user = getCurrentUser(true);
    return { data: stripPassword(user) } as T;
  }

  if (method === 'POST' && path === '/auth/change-password') {
    const user = getCurrentUser(true);
    const req = body as ChangePasswordRequest;
    if (req.current_password !== user.password) {
      throw new ApiClientError(422, 'VALIDATION_ERROR', 'Le mot de passe actuel est incorrect.', {
        current_password: ['Le mot de passe actuel est incorrect.'],
      });
    }
    if (!req.new_password || req.new_password.length < 8) {
      throw new ApiClientError(
        422,
        'VALIDATION_ERROR',
        'Le nouveau mot de passe doit contenir au moins 8 caractères.',
        { new_password: ['Minimum 8 caractères.'] },
      );
    }
    if (req.new_password !== req.new_password_confirmation) {
      throw new ApiClientError(
        422,
        'VALIDATION_ERROR',
        'La confirmation du mot de passe ne correspond pas.',
        { new_password_confirmation: ['Les mots de passe ne correspondent pas.'] },
      );
    }
    user.password = req.new_password;
    user.must_change_password = false;
    logActivity(user, 'Changement de mot de passe', user.login, 'Mot de passe mis à jour.');
    return undefined as T;
  }

  // Tous les autres endpoints bloquent si must_change_password === true
  const user = getCurrentUser(false);

  // ---------- SCHOOL ADMIN ----------
  if (method === 'PUT' && path === '/school') {
    assertRole(user, ['admin']);
    const payload = body as School;
    store.school = {
      ...store.school,
      name: payload.name,
      slogan: payload.slogan,
      about: payload.about,
      highlights: payload.highlights,
      key_figures: payload.key_figures,
      contact: payload.contact,
      updated_at: new Date().toISOString(),
    };
    logActivity(user, 'Mise à jour page école', store.school.name, 'Contenu public modifié.');
    return { data: { ...store.school } } as T;
  }

  if (method === 'POST' && path === '/school/images') {
    assertRole(user, ['admin']);
    const form = body as FormData;
    const type = form.get('type');
    const file = form.get('file');
    if (!(file instanceof File)) {
      throw new ApiClientError(422, 'VALIDATION_ERROR', 'Fichier image requis.');
    }
    if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
      throw new ApiClientError(422, 'VALIDATION_ERROR', 'Le format SVG est interdit (jpg, png, webp uniquement).');
    }
    if (file.size > 2 * 1024 * 1024) {
      throw new ApiClientError(422, 'VALIDATION_ERROR', 'Taille maximale autorisée : 2 Mo.');
    }
    const url = URL.createObjectURL(file);
    if (type === 'logo') store.school.logo_url = url;
    if (type === 'hero') store.school.hero_image_url = url;
    store.school.updated_at = new Date().toISOString();
    return { data: { ...store.school } } as T;
  }

  // ---------- NOTIFICATIONS ----------
  if (method === 'GET' && path === '/notifications') {
    let list = store.notifications.filter((n) => n.user_id === user.id);
    const unreadCount = list.filter((n) => !n.read_at).length;
    if (query.unread === true || query.unread === 'true') {
      list = list.filter((n) => !n.read_at);
    }
    const sorted = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
    const paged = paginate(sorted, query);
    return {
      data: paged.data.map(({ user_id: _uid, ...item }) => item),
      meta: { ...paged.meta, unread_count: unreadCount },
    } as T;
  }

  if (method === 'GET' && path === '/notifications/unread-count') {
    const count = store.notifications.filter((n) => n.user_id === user.id && !n.read_at).length;
    return { data: { count } } as T;
  }

  if (method === 'POST' && path === '/notifications/read-all') {
    const now = new Date().toISOString();
    for (const n of store.notifications) {
      if (n.user_id === user.id && !n.read_at) {
        n.read_at = now;
      }
    }
    return undefined as T;
  }

  const notifReadMatch = path.match(/^\/notifications\/(\d+)\/read$/);
  if (method === 'POST' && notifReadMatch) {
    const notifId = Number(notifReadMatch[1]);
    const notif = store.notifications.find((n) => n.id === notifId && n.user_id === user.id);
    if (!notif) {
      throw new ApiClientError(404, 'NOT_FOUND', 'Ressource introuvable.');
    }
    notif.read_at = new Date().toISOString();
    return undefined as T;
  }

  // ---------- PARENT ----------
  if (method === 'GET' && path === '/me/children') {
    assertRole(user, ['parent']);
    const myStudentIds = store.guardians
      .filter((g) => g.user_id === user.id)
      .map((g) => g.student_id);

    const activeYear = getActiveYear();
    const summaries: ChildSummary[] = myStudentIds
      .map((sid) => {
        const student = buildStudent(sid);
        const enrs = store.enrollments.filter((e) => e.student_id === sid);
        const current = enrs.find((e) => e.academic_year_id === activeYear.id) ?? enrs[0];
        if (!current) return null;
        const unreadCount = store.notifications.filter(
          (n) => n.user_id === user.id && !n.read_at && Number(n.data.student_id) === sid,
        ).length;
        const availableYears = enrs
          .map((e) => {
            const y = store.academicYears.find((ay) => ay.id === e.academic_year_id);
            return y ? { id: y.id, label: y.label } : null;
          })
          .filter((x): x is { id: number; label: string } => x !== null);
        return {
          student,
          enrollment: buildEnrollment(current.id),
          unread_count: unreadCount,
          available_years: availableYears,
        };
      })
      .filter((x): x is ChildSummary => x !== null)
      .sort((a, b) => (a.student.status === 'active' ? -1 : b.student.status === 'active' ? 1 : 0));

    return { data: summaries } as T;
  }

  const buildMockBulletinsForClassroom = (
    classroomId: number,
    period: Period,
    yearLabel: string,
    viewerUserId?: number,
  ): ChildGrades[] => {
    const classroom = store.classrooms.find((c) => c.id === classroomId);
    if (!classroom) return [];

    const activeEnrollments = store.enrollments
      .filter((e) => e.classroom_id === classroomId && e.status === 'active')
      .map((e) => ({ enrollment: e, student: store.students.find((s) => s.id === e.student_id) }))
      .filter((x): x is { enrollment: (typeof store.enrollments)[number]; student: (typeof store.students)[number] } => Boolean(x.student))
      .sort((a, b) => `${a.student.last_name} ${a.student.first_name}`.localeCompare(`${b.student.last_name} ${b.student.first_name}`));

    const raw = activeEnrollments.map(({ enrollment, student }) => {
      const seenAt = viewerUserId ? store.parentGradeViews[`${viewerUserId}:${student.id}`] : undefined;
      const subjectsData: ChildGrades['subjects'] = [];
      let weightedSum = 0;
      let totalCoeff = 0;
      let isProvisional = period.status !== 'closed';

      for (const cs of classroom.subjects ?? []) {
        const subject = store.subjects.find((s) => s.id === cs.subject_id);
        if (!subject) continue;

        const confirmedAssessments = store.assessments.filter(
          (a) =>
            a.classroom_id === classroom.id &&
            a.subject_id === subject.id &&
            a.period_id === period.id &&
            a.status === 'confirmed',
        );

        const grades = confirmedAssessments
          .map((a) => {
            const gr = store.grades.find(
              (g) => g.assessment_id === a.id && g.enrollment_id === enrollment.id,
            );
            if (!gr) return null;
            const isNew = Boolean(a.confirmed_at && (!seenAt || a.confirmed_at > seenAt));
            return {
              assessment_id: a.id,
              type: a.type,
              title: a.title,
              date: a.date,
              value: gr.value,
              is_absent: gr.is_absent,
              max: 20,
              is_new: isNew,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        const numericValues = grades
          .filter((g) => !g.is_absent && g.value !== null)
          .map((g) => g.value as number);

        const average =
          numericValues.length > 0
            ? Math.round((numericValues.reduce((acc, v) => acc + v, 0) / numericValues.length) * 100) /
              100
            : null;

        if (average !== null) {
          weightedSum += average * cs.coefficient;
          totalCoeff += cs.coefficient;
        } else {
          isProvisional = true;
        }

        subjectsData.push({
          subject,
          coefficient: cs.coefficient,
          average,
          grades,
        });
      }

      const overallAverage =
        totalCoeff > 0 ? Math.round((weightedSum / totalCoeff) * 100) / 100 : null;

      return { student, subjectsData, overallAverage, isProvisional };
    });

    const validAverages = raw
      .map((r) => r.overallAverage)
      .filter((v): v is number => v !== null);
    const totalStudents = raw.length;
    const rankedStudents = validAverages.length;
    const classAverage =
      rankedStudents > 0
        ? Math.round((validAverages.reduce((acc, v) => acc + v, 0) / rankedStudents) * 100) / 100
        : null;
    const highestAverage = rankedStudents > 0 ? Math.max(...validAverages) : null;
    const lowestAverage = rankedStudents > 0 ? Math.min(...validAverages) : null;

    return raw.map((item) => {
      const rank =
        item.overallAverage !== null
          ? validAverages.filter((other) => other > item.overallAverage!).length + 1
          : null;

      return {
        student: {
          id: item.student.id,
          first_name: item.student.first_name,
          last_name: item.student.last_name,
          matricule: item.student.matricule,
          photo_url: item.student.photo_url,
        },
        classroom_name: classroom.name,
        academic_year_label: yearLabel,
        period,
        subjects: item.subjectsData,
        overall_average: item.overallAverage,
        is_provisional: item.isProvisional,
        class_stats: {
          rank,
          total_students: totalStudents,
          ranked_students: rankedStudents,
          class_average: classAverage,
          highest_average: highestAverage,
          lowest_average: lowestAverage,
        },
      };
    });
  };

  const classroomBulletinsMatch = path.match(/^\/classrooms\/(\d+)\/bulletins$/);
  if (method === 'GET' && classroomBulletinsMatch) {
    assertRole(user, ['admin']);
    const classroomId = Number(classroomBulletinsMatch[1]);
    const classroom = store.classrooms.find((c) => c.id === classroomId);
    if (!classroom) {
      throw new ApiClientError(404, 'NOT_FOUND', 'Classe introuvable.');
    }
    const year = store.academicYears.find((y) => y.id === classroom.academic_year_id) ?? getActiveYear();
    const period =
      (query.period_id ? year.periods.find((p) => p.id === Number(query.period_id)) : null) ??
      year.periods.find((p) => p.status === 'open') ??
      year.periods[0]!;

    return {
      data: buildMockBulletinsForClassroom(classroomId, period, year.label),
    } as T;
  }

  const childGradesMatch = path.match(/^\/children\/(\d+)\/grades$/);
  if (method === 'GET' && childGradesMatch) {
    assertRole(user, ['parent', 'admin']);
    const studentId = Number(childGradesMatch[1]);
    if (user.role === 'parent') {
      const isMine = store.guardians.some((g) => g.user_id === user.id && g.student_id === studentId);
      if (!isMine) {
        throw new ApiClientError(404, 'NOT_FOUND', 'Ressource introuvable.');
      }
    }

    const activeYear = getActiveYear();
    const yearId = query.academic_year_id ? Number(query.academic_year_id) : activeYear.id;
    const year = store.academicYears.find((y) => y.id === yearId) ?? activeYear;
    const period =
      (query.period_id ? year.periods.find((p) => p.id === Number(query.period_id)) : null) ??
      year.periods.find((p) => p.status === 'open') ??
      year.periods[0]!;

    const enrollment = store.enrollments.find(
      (e) => e.student_id === studentId && e.academic_year_id === year.id,
    );
    const student = store.students.find((s) => s.id === studentId)!;

    if (enrollment) {
      const bulletins = buildMockBulletinsForClassroom(
        enrollment.classroom_id,
        period,
        year.label,
        user.id,
      );
      const found = bulletins.find((b) => b.student.id === studentId);
      if (found) {
        return { data: found } as T;
      }
    }

    const fallback: ChildGrades = {
      student: {
        id: student.id,
        first_name: student.first_name,
        last_name: student.last_name,
        matricule: student.matricule,
        photo_url: student.photo_url,
      },
      academic_year_label: year.label,
      period,
      subjects: [],
      overall_average: null,
      is_provisional: true,
      class_stats: {
        rank: null,
        total_students: 0,
        ranked_students: 0,
        class_average: null,
        highest_average: null,
        lowest_average: null,
      },
    };

    return { data: fallback } as T;
  }

  const childSeenMatch = path.match(/^\/children\/(\d+)\/seen$/);
  if (method === 'POST' && childSeenMatch) {
    assertRole(user, ['parent']);
    const studentId = Number(childSeenMatch[1]);
    const isMine = store.guardians.some((g) => g.user_id === user.id && g.student_id === studentId);
    if (!isMine) {
      throw new ApiClientError(404, 'NOT_FOUND', 'Ressource introuvable.');
    }
    const now = new Date().toISOString();
    store.parentGradeViews[`${user.id}:${studentId}`] = now;
    for (const n of store.notifications) {
      if (n.user_id === user.id && !n.read_at && Number(n.data.student_id) === studentId) {
        n.read_at = now;
      }
    }
    return undefined as T;
  }

  // ---------- TEACHER ----------
  if (method === 'GET' && path === '/me/teaching') {
    assertRole(user, ['teacher']);
    const activeYear = getActiveYear();
    const currentPeriod = activeYear.periods.find((p) => p.status === 'open') ?? null;

    const myAssignments = store.teachingAssignments.filter((ta) => {
      const cr = store.classrooms.find((c) => c.id === ta.classroom_id);
      return ta.teacher_id === user.id && cr?.academic_year_id === activeYear.id;
    });

    const overview: TeachingOverview = {
      academic_year: { id: activeYear.id, label: activeYear.label },
      current_period: currentPeriod,
      assignments: myAssignments.map((ta) => {
        const crRef = buildClassroomRef(ta.classroom_id);
        const subject = store.subjects.find((s) => s.id === ta.subject_id)!;
        const studentsCount = store.enrollments.filter(
          (e) => e.classroom_id === ta.classroom_id && e.status === 'active',
        ).length;
        const related = store.assessments.filter(
          (a) =>
            a.teacher_id === user.id &&
            a.classroom_id === ta.classroom_id &&
            a.subject_id === ta.subject_id &&
            (!currentPeriod || a.period_id === currentPeriod.id),
        );
        return {
          id: ta.id,
          classroom: crRef,
          subject,
          students_count: studentsCount,
          assessments: {
            draft: related.filter((a) => a.status === 'draft').length,
            submitted: related.filter((a) => a.status === 'submitted').length,
            confirmed: related.filter((a) => a.status === 'confirmed').length,
          },
        };
      }),
    };

    return { data: overview } as T;
  }

  // ---------- ASSESSMENTS ----------
  if (method === 'GET' && path === '/assessments') {
    assertRole(user, ['admin', 'teacher']);
    let items = store.assessments;
    if (user.role === 'teacher') {
      items = items.filter((a) => a.teacher_id === user.id);
    } else if (query.teacher_id) {
      items = items.filter((a) => a.teacher_id === Number(query.teacher_id));
    }
    if (query.classroom_id) {
      items = items.filter((a) => a.classroom_id === Number(query.classroom_id));
    }
    if (query.subject_id) {
      items = items.filter((a) => a.subject_id === Number(query.subject_id));
    }
    if (query.period_id) {
      items = items.filter((a) => a.period_id === Number(query.period_id));
    }
    if (query.status) {
      items = items.filter((a) => a.status === String(query.status));
    }
    const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date));
    const built = sorted.map((a) => buildAssessment(a.id));
    return paginate(built, query) as T;
  }

  if (method === 'POST' && path === '/assessments') {
    assertRole(user, ['teacher']);
    const req = body as AssessmentInput;
    const assigned = store.teachingAssignments.some(
      (ta) =>
        ta.teacher_id === user.id &&
        ta.classroom_id === req.classroom_id &&
        ta.subject_id === req.subject_id,
    );
    if (!assigned) {
      throw new ApiClientError(403, 'FORBIDDEN', 'Cette classe ou cette matière ne vous est pas attribuée.');
    }
    const period = findPeriod(req.period_id);
    if (period.status === 'closed') {
      throw new ApiClientError(409, 'PERIOD_CLOSED', 'Ce trimestre est clôturé : aucune évaluation ne peut être créée.');
    }
    if (req.date < period.starts_on || req.date > period.ends_on) {
      throw new ApiClientError(
        422,
        'VALIDATION_ERROR',
        `La date doit être comprise entre ${period.starts_on} et ${period.ends_on}.`,
        { date: ['Date hors bornes du trimestre.'] },
      );
    }
    const created = {
      id: nextId(),
      classroom_id: req.classroom_id,
      subject_id: req.subject_id,
      period_id: req.period_id,
      teacher_id: user.id,
      type: req.type,
      title: req.title.trim(),
      date: req.date,
      status: 'draft' as const,
      submitted_at: null,
      confirmed_at: null,
      version: 1,
    };
    store.assessments.push(created);
    logActivity(user, 'Création évaluation', created.title, `Statut brouillon.`);
    return { data: buildAssessment(created.id) } as T;
  }

  const assessmentIdMatch = path.match(/^\/assessments\/(\d+)$/);
  if (assessmentIdMatch) {
    const assessmentId = Number(assessmentIdMatch[1]);
    const a = store.assessments.find((item) => item.id === assessmentId);
    if (!a) throw new ApiClientError(404, 'NOT_FOUND', 'Évaluation introuvable.');
    if (user.role === 'teacher' && a.teacher_id !== user.id) {
      throw new ApiClientError(403, 'FORBIDDEN', 'Vous n’avez pas accès à cette évaluation.');
    }

    if (method === 'GET') {
      assertRole(user, ['admin', 'teacher']);
      return { data: buildAssessmentDetail(a.id) } as T;
    }

    if (method === 'PATCH') {
      assertRole(user, ['teacher']);
      const period = findPeriod(a.period_id);
      if (period.status === 'closed') {
        throw new ApiClientError(409, 'PERIOD_CLOSED', 'Ce trimestre est clôturé.');
      }
      if (a.status !== 'draft') {
        throw new ApiClientError(409, 'ASSESSMENT_LOCKED', 'Cette évaluation a déjà été soumise.');
      }
      const req = body as AssessmentUpdate;
      if (req.title !== undefined) a.title = req.title.trim();
      if (req.type !== undefined) a.type = req.type;
      if (req.date !== undefined) a.date = req.date;
      a.version += 1;
      return { data: buildAssessment(a.id) } as T;
    }

    if (method === 'DELETE') {
      assertRole(user, ['teacher']);
      const period = findPeriod(a.period_id);
      if (period.status === 'closed') {
        throw new ApiClientError(409, 'PERIOD_CLOSED', 'Ce trimestre est clôturé.');
      }
      if (a.status !== 'draft') {
        throw new ApiClientError(409, 'ASSESSMENT_LOCKED', 'Cette évaluation a déjà été soumise.');
      }
      store.assessments = store.assessments.filter((item) => item.id !== a.id);
      store.grades = store.grades.filter((g) => g.assessment_id !== a.id);
      return undefined as T;
    }
  }

  const assessmentGradesMatch = path.match(/^\/assessments\/(\d+)\/grades$/);
  if (method === 'PUT' && assessmentGradesMatch) {
    assertRole(user, ['admin', 'teacher']);
    const assessmentId = Number(assessmentGradesMatch[1]);
    const a = store.assessments.find((item) => item.id === assessmentId);
    if (!a) throw new ApiClientError(404, 'NOT_FOUND', 'Évaluation introuvable.');
    if (user.role === 'teacher' && a.teacher_id !== user.id) {
      throw new ApiClientError(403, 'FORBIDDEN', 'Vous n’avez pas accès à cette évaluation.');
    }
    const period = findPeriod(a.period_id);
    if (period.status === 'closed') {
      throw new ApiClientError(409, 'PERIOD_CLOSED', 'Ce trimestre est clôturé.');
    }
    const req = body as GradesBulkRequest;
    if (req.version !== a.version) {
      throw new ApiClientError(
        409,
        'ASSESSMENT_LOCKED',
        'Cette évaluation a été modifiée par ailleurs. Rechargez la page.',
      );
    }
    if (user.role === 'teacher' && a.status !== 'draft') {
      throw new ApiClientError(409, 'ASSESSMENT_LOCKED', 'Cette évaluation est déjà soumise.');
    }
    if (user.role === 'admin' && a.status === 'confirmed') {
      throw new ApiClientError(
        409,
        'ASSESSMENT_LOCKED',
        'Rouvrez l’évaluation avant de modifier une note confirmée.',
      );
    }

    for (const gInput of req.grades) {
      const enr = store.enrollments.find((e) => e.id === gInput.enrollment_id);
      if (!enr || enr.classroom_id !== a.classroom_id || enr.status !== 'active') {
        throw new ApiClientError(
          422,
          'ENROLLMENT_NOT_ACTIVE',
          'Cet élève n’est plus actif dans cette classe : aucune note ne peut lui être attribuée.',
          { enrollment_id: [gInput.enrollment_id] },
        );
      }
      const isAbsent = Boolean(gInput.is_absent);
      const val = isAbsent ? null : gInput.value ?? null;
      if (val !== null) {
        const scaled = Math.round(val * 100);
        if (val < 0 || val > 20 || scaled % 25 !== 0) {
          throw new ApiClientError(
            422,
            'VALIDATION_ERROR',
            'La note doit être comprise entre 0 et 20 par pas de 0,25.',
          );
        }
      }
      const existing = store.grades.find(
        (g) => g.assessment_id === a.id && g.enrollment_id === gInput.enrollment_id,
      );
      if (existing) {
        existing.value = val;
        existing.is_absent = isAbsent;
        existing.comment = gInput.comment ?? null;
        existing.needs_review = false;
      } else {
        store.grades.push({
          assessment_id: a.id,
          enrollment_id: gInput.enrollment_id,
          value: val,
          is_absent: isAbsent,
          comment: gInput.comment ?? null,
          needs_review: false,
        });
      }
    }

    a.version += 1;
    if (a.status === 'submitted' && user.role === 'admin') {
      logActivity(user, 'Correction admin', a.title, `Grille corrigée (v${a.version}).`);
    }
    return { data: buildAssessmentDetail(a.id) } as T;
  }

  const assessmentSubmitMatch = path.match(/^\/assessments\/(\d+)\/submit$/);
  if (method === 'POST' && assessmentSubmitMatch) {
    assertRole(user, ['teacher']);
    const a = store.assessments.find((item) => item.id === Number(assessmentSubmitMatch[1]));
    if (!a) throw new ApiClientError(404, 'NOT_FOUND', 'Évaluation introuvable.');
    if (a.teacher_id !== user.id) throw new ApiClientError(403, 'FORBIDDEN', 'Accès refusé.');
    const period = findPeriod(a.period_id);
    if (period.status === 'closed') {
      throw new ApiClientError(409, 'PERIOD_CLOSED', 'Ce trimestre est clôturé.');
    }
    const req = body as VersionRequest;
    if (req.version !== a.version || a.status !== 'draft') {
      throw new ApiClientError(409, 'ASSESSMENT_LOCKED', 'Cette évaluation a été modifiée. Rechargez la page.');
    }

    const activeEnrs = store.enrollments.filter(
      (e) => e.classroom_id === a.classroom_id && e.status === 'active',
    );
    const missing = activeEnrs
      .filter((enr) => {
        const g = store.grades.find((gr) => gr.assessment_id === a.id && gr.enrollment_id === enr.id);
        return !g || (!g.is_absent && g.value === null);
      })
      .map((e) => e.id);

    if (missing.length > 0) {
      throw new ApiClientError(
        422,
        'ASSESSMENT_INCOMPLETE',
        `Il manque des notes pour ${missing.length} élève(s).`,
        { missing_enrollment_ids: missing },
      );
    }

    a.status = 'submitted';
    a.submitted_at = new Date().toISOString();
    a.version += 1;

    const classroom = store.classrooms.find((c) => c.id === a.classroom_id);
    const subject = store.subjects.find((s) => s.id === a.subject_id);
    for (const admin of store.users.filter((u) => u.role === 'admin' && u.status === 'active')) {
      store.notifications.unshift({
        id: nextId(),
        user_id: admin.id,
        type: 'assessment_submitted',
        title: 'Évaluation soumise à validation',
        body: `${user.first_name} ${user.last_name} a soumis « ${a.title} » (${classroom?.name ?? ''} · ${subject?.name ?? ''}).`,
        data: { assessment_id: a.id, classroom_id: a.classroom_id },
        read_at: null,
        created_at: new Date().toISOString(),
      });
    }
    logActivity(user, 'Soumission évaluation', a.title, `Statut soumis (v${a.version}).`);
    return { data: buildAssessment(a.id) } as T;
  }

  const assessmentConfirmMatch = path.match(/^\/assessments\/(\d+)\/confirm$/);
  if (method === 'POST' && assessmentConfirmMatch) {
    assertRole(user, ['admin']);
    const a = store.assessments.find((item) => item.id === Number(assessmentConfirmMatch[1]));
    if (!a) throw new ApiClientError(404, 'NOT_FOUND', 'Évaluation introuvable.');
    const period = findPeriod(a.period_id);
    if (period.status === 'closed') {
      throw new ApiClientError(409, 'PERIOD_CLOSED', 'Ce trimestre est clôturé.');
    }
    const req = body as VersionRequest;
    if (req.version !== a.version || a.status !== 'submitted') {
      throw new ApiClientError(409, 'ASSESSMENT_LOCKED', 'Cette évaluation a été modifiée. Rechargez la page.');
    }
    const hasNeedsReview = store.grades.some(
      (g) => g.assessment_id === a.id && g.needs_review,
    );
    if (hasNeedsReview) {
      throw new ApiClientError(
        409,
        'CONFLICT',
        'Certaines notes sont marquées « à vérifier ». Enregistrez à nouveau la grille avant de confirmer.',
      );
    }

    a.status = 'confirmed';
    a.confirmed_at = new Date().toISOString();
    a.version += 1;

    const subject = store.subjects.find((s) => s.id === a.subject_id);
    const gradesForAssessment = store.grades.filter((g) => g.assessment_id === a.id);
    for (const gr of gradesForAssessment) {
      const enr = store.enrollments.find((e) => e.id === gr.enrollment_id);
      if (!enr) continue;
      const st = store.students.find((s) => s.id === enr.student_id);
      const guardians = store.guardians.filter((gu) => gu.student_id === enr.student_id);
      for (const gu of guardians) {
        store.notifications.unshift({
          id: nextId(),
          user_id: gu.user_id,
          type: 'grade_confirmed',
          title: `Nouvelle note en ${subject?.name ?? 'Matière'}`,
          body: `${st?.first_name ?? 'Votre enfant'} a une nouvelle note en ${subject?.name ?? ''} (${a.title}).`,
          data: {
            student_id: enr.student_id,
            assessment_id: a.id,
            subject_id: a.subject_id,
            period_id: a.period_id,
          },
          read_at: null,
          created_at: new Date().toISOString(),
        });
      }
    }

    logActivity(user, 'Confirmation évaluation', a.title, `Notes publiées aux parents (v${a.version}).`);
    return { data: buildAssessment(a.id) } as T;
  }

  const assessmentReopenMatch = path.match(/^\/assessments\/(\d+)\/reopen$/);
  if (method === 'POST' && assessmentReopenMatch) {
    assertRole(user, ['admin']);
    const a = store.assessments.find((item) => item.id === Number(assessmentReopenMatch[1]));
    if (!a) throw new ApiClientError(404, 'NOT_FOUND', 'Évaluation introuvable.');
    const period = findPeriod(a.period_id);
    if (period.status === 'closed') {
      throw new ApiClientError(409, 'PERIOD_CLOSED', 'Ce trimestre est clôturé.');
    }
    const req = body as ReopenRequest;
    if (!req.reason || req.reason.trim().length < 3) {
      throw new ApiClientError(422, 'VALIDATION_ERROR', 'Un motif d’au moins 3 caractères est obligatoire.');
    }
    a.status = 'submitted';
    a.version += 1;
    logActivity(user, 'Réouverture évaluation', a.title, `Motif : ${req.reason.trim()}`);
    return { data: buildAssessment(a.id) } as T;
  }

  // ---------- ADMIN DASHBOARD ----------
  if (method === 'GET' && path === '/admin/dashboard') {
    assertRole(user, ['admin']);
    const activeYear = getActiveYear();
    const currentPeriod = activeYear.periods.find((p) => p.status === 'open') ?? null;
    const yearClassrooms = store.classrooms.filter((c) => c.academic_year_id === activeYear.id);
    const yearEnrs = store.enrollments.filter((e) => e.academic_year_id === activeYear.id);

    const data: DashboardAdmin = {
      assessments_to_confirm: store.assessments.filter((a) => a.status === 'submitted').length,
      students_active: yearEnrs.filter((e) => e.status === 'active').length,
      students_inactive: yearEnrs.filter((e) => e.status === 'inactive').length,
      classrooms: yearClassrooms.length,
      current_period: currentPeriod,
    };
    return { data } as T;
  }

  // ---------- LEVELS ----------
  if (method === 'GET' && path === '/levels') {
    return { data: [...store.levels] } as T;
  }

  // ---------- ACADEMIC YEARS & PERIODS ----------
  if (method === 'GET' && path === '/academic-years') {
    return { data: [...store.academicYears] } as T;
  }

  if (method === 'POST' && path === '/academic-years') {
    assertRole(user, ['admin']);
    const req = body as AcademicYearInput;
    const id = nextId();
    const created: AcademicYear = {
      id,
      label: req.label.trim(),
      starts_on: req.starts_on,
      ends_on: req.ends_on,
      status: 'draft',
      periods: [
        { id: nextId(), academic_year_id: id, name: 'Trimestre 1', order: 1, starts_on: req.starts_on, ends_on: req.ends_on, status: 'upcoming' },
        { id: nextId(), academic_year_id: id, name: 'Trimestre 2', order: 2, starts_on: req.starts_on, ends_on: req.ends_on, status: 'upcoming' },
        { id: nextId(), academic_year_id: id, name: 'Trimestre 3', order: 3, starts_on: req.starts_on, ends_on: req.ends_on, status: 'upcoming' },
      ],
    };
    store.academicYears.push(created);
    logActivity(user, 'Création année scolaire', created.label, 'Créée en brouillon avec 3 trimestres.');
    return { data: created } as T;
  }

  const yearActivateMatch = path.match(/^\/academic-years\/(\d+)\/activate$/);
  if (method === 'POST' && yearActivateMatch) {
    assertRole(user, ['admin']);
    const target = store.academicYears.find((y) => y.id === Number(yearActivateMatch[1]));
    if (!target) throw new ApiClientError(404, 'NOT_FOUND', 'Année introuvable.');
    for (const y of store.academicYears) {
      if (y.status === 'active') {
        y.status = 'closed';
        for (const p of y.periods) p.status = 'closed';
      }
    }
    target.status = 'active';
    if (target.periods[0]) target.periods[0].status = 'open';
    logActivity(user, 'Activation année scolaire', target.label, 'Année activée.');
    return { data: target } as T;
  }

  const yearCloneMatch = path.match(/^\/academic-years\/(\d+)\/clone-structure$/);
  if (method === 'POST' && yearCloneMatch) {
    assertRole(user, ['admin']);
    const targetId = Number(yearCloneMatch[1]);
    const target = store.academicYears.find((y) => y.id === targetId);
    if (!target) throw new ApiClientError(404, 'NOT_FOUND', 'Année cible introuvable.');
    const req = body as CloneStructureRequest;
    const sourceClassrooms = store.classrooms.filter((c) => c.academic_year_id === req.source_academic_year_id);
    const idMap = new Map<number, number>();
    for (const sc of sourceClassrooms) {
      const newCrId = nextId();
      idMap.set(sc.id, newCrId);
      store.classrooms.push({
        id: newCrId,
        academic_year_id: targetId,
        level_id: sc.level_id,
        name: sc.name,
        subjects: sc.subjects.map((s) => ({ ...s })),
      });
    }
    if (req.copy_teaching_assignments) {
      const sourceTas = store.teachingAssignments.filter((ta) => idMap.has(ta.classroom_id));
      for (const ta of sourceTas) {
        store.teachingAssignments.push({
          id: nextId(),
          teacher_id: ta.teacher_id,
          classroom_id: idMap.get(ta.classroom_id)!,
          subject_id: ta.subject_id,
        });
      }
    }
    return { data: target } as T;
  }

  const promoPreviewMatch = path.match(/^\/academic-years\/(\d+)\/promotion\/preview$/);
  if (method === 'GET' && promoPreviewMatch) {
    assertRole(user, ['admin']);
    const yearId = Number(promoPreviewMatch[1]);
    const year = store.academicYears.find((y) => y.id === yearId);
    if (!year) throw new ApiClientError(404, 'NOT_FOUND', 'Année introuvable.');
    const enrs = store.enrollments.filter((e) => e.academic_year_id === yearId);
    const items: PromotionPreview['items'] = [];
    const summary = { promoted: 0, repeated: 0, graduated: 0, left: 0 };

    for (const enr of enrs) {
      const st = store.students.find((s) => s.id === enr.student_id)!;
      const cr = store.classrooms.find((c) => c.id === enr.classroom_id)!;
      const lvl = store.levels.find((l) => l.id === cr.level_id)!;
      const nextLvl = store.levels.find((l) => l.order === lvl.order + 1) ?? null;

      let proposed: 'promoted' | 'repeated' | 'graduated' | 'left';
      let needsAttention = false;
      if (enr.status === 'inactive') {
        proposed = 'left';
        needsAttention = true;
      } else if (!nextLvl) {
        proposed = 'graduated';
      } else {
        proposed = 'promoted';
      }
      summary[proposed] += 1;
      items.push({
        enrollment_id: enr.id,
        student: {
          id: st.id,
          first_name: st.first_name,
          last_name: st.last_name,
          matricule: st.matricule,
          photo_url: st.photo_url,
        },
        from_classroom: { id: cr.id, name: cr.name },
        enrollment_status: enr.status,
        proposed_outcome: proposed,
        proposed_level: proposed === 'promoted' ? nextLvl : null,
        needs_attention: needsAttention,
      });
    }

    return {
      data: {
        from_year: { id: year.id, label: year.label },
        items,
        summary,
      },
    } as T;
  }

  const promoApplyMatch = path.match(/^\/academic-years\/(\d+)\/promotion\/apply$/);
  if (method === 'POST' && promoApplyMatch) {
    assertRole(user, ['admin']);
    const fromYearId = Number(promoApplyMatch[1]);
    const req = body as PromotionApplyRequest;
    if (req.to_academic_year_id === fromYearId) {
      throw new ApiClientError(422, 'VALIDATION_ERROR', 'L’année cible doit être différente de l’année source.');
    }
    const pendingAssessments = store.assessments.some((a) => {
      const p = findPeriod(a.period_id);
      return p.academic_year_id === fromYearId && a.status !== 'confirmed';
    });
    if (pendingAssessments) {
      throw new ApiClientError(
        409,
        'CONFLICT',
        'Certaines évaluations de l’année source sont encore en brouillon ou soumises.',
      );
    }

    let createdCount = 0;
    const summary = { promoted: 0, repeated: 0, graduated: 0, left: 0 };
    for (const decision of req.decisions) {
      const enr = store.enrollments.find((e) => e.id === decision.enrollment_id);
      if (!enr) continue;
      enr.status = 'completed';
      enr.outcome = decision.outcome;
      summary[decision.outcome] += 1;
      if ((decision.outcome === 'promoted' || decision.outcome === 'repeated') && decision.target_classroom_id) {
        store.enrollments.push({
          id: nextId(),
          student_id: enr.student_id,
          academic_year_id: req.to_academic_year_id,
          classroom_id: decision.target_classroom_id,
          status: 'active',
          outcome: null,
          inactive_reason: null,
          status_changed_at: null,
        });
        createdCount += 1;
      }
    }
    logActivity(user, 'Passage d’année appliqué', `Année #${fromYearId} -> #${req.to_academic_year_id}`, `${createdCount} inscriptions créées.`);
    const result: PromotionApplyResult = { created_enrollments: createdCount, summary };
    return { data: result } as T;
  }

  const periodMatch = path.match(/^\/periods\/(\d+)$/);
  if (method === 'PATCH' && periodMatch) {
    assertRole(user, ['admin']);
    const period = findPeriod(Number(periodMatch[1]));
    const req = body as PeriodInput;
    if (req.name !== undefined) period.name = req.name;
    if (req.starts_on !== undefined) period.starts_on = req.starts_on;
    if (req.ends_on !== undefined) period.ends_on = req.ends_on;
    if (req.status !== undefined) period.status = req.status;
    logActivity(user, 'Mise à jour trimestre', period.name, `Statut : ${period.status}`);
    return { data: period } as T;
  }

  // ---------- CLASSROOMS & SUBJECTS & TEACHING ASSIGNMENTS ----------
  if (method === 'GET' && path === '/classrooms') {
    assertRole(user, ['admin', 'teacher']);
    const yearId = query.academic_year_id ? Number(query.academic_year_id) : getActiveYear().id;
    let list = store.classrooms.filter((c) => c.academic_year_id === yearId);
    if (user.role === 'teacher') {
      const allowedIds = new Set(
        store.teachingAssignments.filter((ta) => ta.teacher_id === user.id).map((ta) => ta.classroom_id),
      );
      list = list.filter((c) => allowedIds.has(c.id));
    }
    return paginate(list.map((c) => buildClassroom(c.id)), query) as T;
  }

  if (method === 'POST' && path === '/classrooms') {
    assertRole(user, ['admin']);
    const req = body as ClassroomInput;
    const created = {
      id: nextId(),
      academic_year_id: req.academic_year_id,
      level_id: req.level_id,
      name: req.name.trim(),
      subjects: [],
    };
    store.classrooms.push(created);
    logActivity(user, 'Création classe', created.name, 'Classe ajoutée.');
    return { data: buildClassroom(created.id) } as T;
  }

  const classroomSubjectsMatch = path.match(/^\/classrooms\/(\d+)\/subjects$/);
  if (method === 'PUT' && classroomSubjectsMatch) {
    assertRole(user, ['admin']);
    const cr = store.classrooms.find((c) => c.id === Number(classroomSubjectsMatch[1]));
    if (!cr) throw new ApiClientError(404, 'NOT_FOUND', 'Classe introuvable.');
    const req = body as ClassroomSubjectsInput;
    cr.subjects = req.subjects.map((s) => ({ subject_id: s.subject_id, coefficient: s.coefficient }));
    return { data: buildClassroom(cr.id) } as T;
  }

  if (method === 'GET' && path === '/subjects') {
    return { data: [...store.subjects] } as T;
  }

  if (method === 'POST' && path === '/subjects') {
    assertRole(user, ['admin']);
    const req = body as SubjectInput;
    const created = { id: nextId(), name: req.name.trim(), code: req.code.trim().toUpperCase() };
    store.subjects.push(created);
    return { data: created } as T;
  }

  if (method === 'GET' && path === '/teaching-assignments') {
    assertRole(user, ['admin']);
    let list = store.teachingAssignments;
    if (query.teacher_id) list = list.filter((ta) => ta.teacher_id === Number(query.teacher_id));
    if (query.classroom_id) list = list.filter((ta) => ta.classroom_id === Number(query.classroom_id));
    const built: TeachingAssignment[] = list.map((ta) => {
      const t = store.users.find((u) => u.id === ta.teacher_id)!;
      const s = store.subjects.find((sub) => sub.id === ta.subject_id)!;
      return {
        id: ta.id,
        teacher: { id: t.id, first_name: t.first_name, last_name: t.last_name },
        classroom: buildClassroomRef(ta.classroom_id),
        subject: s,
      };
    });
    return paginate(built, query) as T;
  }

  if (method === 'POST' && path === '/teaching-assignments') {
    assertRole(user, ['admin']);
    const req = body as TeachingAssignmentInput;
    const teacher = store.users.find((u) => u.id === req.teacher_id && u.role === 'teacher');
    if (!teacher) {
      throw new ApiClientError(422, 'VALIDATION_ERROR', 'L’utilisateur sélectionné n’est pas un enseignant.');
    }
    const created = {
      id: nextId(),
      teacher_id: req.teacher_id,
      classroom_id: req.classroom_id,
      subject_id: req.subject_id,
    };
    store.teachingAssignments.push(created);
    const subject = store.subjects.find((s) => s.id === created.subject_id)!;
    return {
      data: {
        id: created.id,
        teacher: { id: teacher.id, first_name: teacher.first_name, last_name: teacher.last_name },
        classroom: buildClassroomRef(created.classroom_id),
        subject,
      },
    } as T;
  }

  const taDeleteMatch = path.match(/^\/teaching-assignments\/(\d+)$/);
  if (method === 'DELETE' && taDeleteMatch) {
    assertRole(user, ['admin']);
    const id = Number(taDeleteMatch[1]);
    store.teachingAssignments = store.teachingAssignments.filter((ta) => ta.id !== id);
    return undefined as T;
  }

  // ---------- USERS ----------
  if (method === 'GET' && path === '/users') {
    assertRole(user, ['admin']);
    let list = store.users;
    if (query.role) list = list.filter((u) => u.role === String(query.role));
    if (query.status) list = list.filter((u) => u.status === String(query.status));
    if (query.q) {
      const q = String(query.q).toLowerCase();
      list = list.filter((u) =>
        `${u.first_name} ${u.last_name} ${u.login} ${u.email ?? ''} ${u.phone ?? ''}`
          .toLowerCase()
          .includes(q),
      );
    }
    return paginate(list.map(stripPassword), query) as T;
  }

  if (method === 'POST' && path === '/users') {
    assertRole(user, ['admin']);
    const req = body as UserInput;
    const temp = generateTempPassword();
    const login = req.phone?.trim() || req.email?.trim() || `user${nextId()}@csp.bj`;
    const created: MockUserRecord = {
      id: nextId(),
      first_name: req.first_name.trim(),
      last_name: req.last_name.trim().toUpperCase(),
      login,
      email: req.email?.trim() || null,
      phone: req.phone?.trim() || null,
      role: req.role,
      status: 'active',
      must_change_password: true,
      created_at: new Date().toISOString(),
      password: temp,
    };
    store.users.unshift(created);
    logActivity(user, 'Création compte', `${created.first_name} ${created.last_name}`, `Rôle : ${created.role}`);
    return { data: { ...stripPassword(created), temporary_password: temp } } as T;
  }

  const userPatchMatch = path.match(/^\/users\/(\d+)$/);
  if (method === 'PATCH' && userPatchMatch) {
    assertRole(user, ['admin']);
    const target = store.users.find((u) => u.id === Number(userPatchMatch[1]));
    if (!target) throw new ApiClientError(404, 'NOT_FOUND', 'Utilisateur introuvable.');
    const req = body as UserUpdate;
    if (req.role && target.id === user.id && req.role !== user.role) {
      throw new ApiClientError(422, 'VALIDATION_ERROR', 'Vous ne pouvez pas modifier votre propre rôle.', {
        role: ['Auto-modification interdite.'],
      });
    }
    if (req.first_name !== undefined) target.first_name = req.first_name.trim();
    if (req.last_name !== undefined) target.last_name = req.last_name.trim().toUpperCase();
    if (req.email !== undefined) target.email = req.email;
    if (req.phone !== undefined) target.phone = req.phone;
    if (req.role !== undefined) target.role = req.role;
    return { data: stripPassword(target) } as T;
  }

  const userResetMatch = path.match(/^\/users\/(\d+)\/reset-password$/);
  if (method === 'POST' && userResetMatch) {
    assertRole(user, ['admin']);
    const target = store.users.find((u) => u.id === Number(userResetMatch[1]));
    if (!target) throw new ApiClientError(404, 'NOT_FOUND', 'Utilisateur introuvable.');
    const temp = generateTempPassword();
    target.password = temp;
    target.must_change_password = true;
    logActivity(user, 'Réinitialisation mot de passe', `${target.first_name} ${target.last_name}`, 'Jetons révoqués.');
    return { data: { temporary_password: temp } } as T;
  }

  const userSuspendMatch = path.match(/^\/users\/(\d+)\/suspend$/);
  if (method === 'POST' && userSuspendMatch) {
    assertRole(user, ['admin']);
    const target = store.users.find((u) => u.id === Number(userSuspendMatch[1]));
    if (!target) throw new ApiClientError(404, 'NOT_FOUND', 'Utilisateur introuvable.');
    if (target.id === user.id) {
      throw new ApiClientError(422, 'VALIDATION_ERROR', 'Impossible de suspendre votre propre compte.');
    }
    const activeAdmins = store.users.filter((u) => u.role === 'admin' && u.status === 'active');
    if (target.role === 'admin' && activeAdmins.length <= 1) {
      throw new ApiClientError(409, 'CONFLICT', 'Impossible de suspendre le dernier administrateur actif.');
    }
    target.status = 'suspended';
    logActivity(user, 'Suspension compte', `${target.first_name} ${target.last_name}`, 'Accès révoqué.');
    return { data: stripPassword(target) } as T;
  }

  const userReactivateMatch = path.match(/^\/users\/(\d+)\/reactivate$/);
  if (method === 'POST' && userReactivateMatch) {
    assertRole(user, ['admin']);
    const target = store.users.find((u) => u.id === Number(userReactivateMatch[1]));
    if (!target) throw new ApiClientError(404, 'NOT_FOUND', 'Utilisateur introuvable.');
    target.status = 'active';
    return { data: stripPassword(target) } as T;
  }

  // ---------- STUDENTS & ENROLLMENTS & IMPORTS ----------
  if (method === 'GET' && path === '/students') {
    assertRole(user, ['admin']);
    let list = store.students.map((s) => buildStudent(s.id));
    if (query.q) {
      const q = String(query.q).toLowerCase();
      list = list.filter((s) =>
        `${s.first_name} ${s.last_name} ${s.matricule}`.toLowerCase().includes(q),
      );
    }
    if (query.status) {
      list = list.filter((s) => s.status === String(query.status));
    }
    if (query.classroom_id) {
      list = list.filter((s) => s.current_enrollment?.classroom.id === Number(query.classroom_id));
    }
    return paginate(list, query) as T;
  }

  if (method === 'POST' && path === '/students') {
    assertRole(user, ['admin']);
    const req = body as StudentInput;
    const id = nextId();
    const matricule = req.matricule?.trim() || `CSP-2026-${String(id).slice(-3)}`;
    store.students.unshift({
      id,
      matricule,
      first_name: req.first_name.trim(),
      last_name: req.last_name.trim().toUpperCase(),
      birth_date: req.birth_date,
      sex: req.sex,
      photo_url: null,
    });
    if (req.classroom_id) {
      store.enrollments.push({
        id: nextId(),
        student_id: id,
        academic_year_id: getActiveYear().id,
        classroom_id: req.classroom_id,
        status: 'active',
        outcome: null,
        inactive_reason: null,
        status_changed_at: null,
      });
    }
    logActivity(user, 'Création élève', `${req.first_name} ${req.last_name}`, `Matricule ${matricule}`);
    return { data: buildStudent(id) } as T;
  }

  const studentIdMatch = path.match(/^\/students\/(\d+)$/);
  if (studentIdMatch) {
    assertRole(user, ['admin']);
    const sid = Number(studentIdMatch[1]);
    if (method === 'GET') {
      return { data: buildStudentDetail(sid) } as T;
    }
    if (method === 'PATCH') {
      const st = store.students.find((s) => s.id === sid);
      if (!st) throw new ApiClientError(404, 'NOT_FOUND', 'Élève introuvable.');
      const req = body as StudentInput;
      st.first_name = req.first_name.trim();
      st.last_name = req.last_name.trim().toUpperCase();
      st.birth_date = req.birth_date;
      st.sex = req.sex;
      return { data: buildStudent(sid) } as T;
    }
  }

  const studentGuardiansMatch = path.match(/^\/students\/(\d+)\/guardians$/);
  if (method === 'PUT' && studentGuardiansMatch) {
    assertRole(user, ['admin']);
    const sid = Number(studentGuardiansMatch[1]);
    const req = body as GuardiansInput;
    store.guardians = store.guardians.filter((g) => g.student_id !== sid);
    for (const g of req.guardians) {
      store.guardians.push({ student_id: sid, user_id: g.user_id, relationship: g.relationship });
    }
    return { data: buildStudentDetail(sid) } as T;
  }

  if (method === 'POST' && path === '/enrollments') {
    assertRole(user, ['admin']);
    const req = body as EnrollmentInput;
    const id = nextId();
    store.enrollments.push({
      id,
      student_id: req.student_id,
      academic_year_id: req.academic_year_id,
      classroom_id: req.classroom_id,
      status: 'active',
      outcome: null,
      inactive_reason: null,
      status_changed_at: null,
    });
    return { data: buildEnrollment(id) } as T;
  }

  const enrollmentPatchMatch = path.match(/^\/enrollments\/(\d+)$/);
  if (method === 'PATCH' && enrollmentPatchMatch) {
    assertRole(user, ['admin']);
    const enr = store.enrollments.find((e) => e.id === Number(enrollmentPatchMatch[1]));
    if (!enr) throw new ApiClientError(404, 'NOT_FOUND', 'Inscription introuvable.');
    const hasGrades = store.grades.some((g) => g.enrollment_id === enr.id);
    if (hasGrades) {
      throw new ApiClientError(
        409,
        'CONFLICT',
        'Des notes ont déjà été saisies pour cet élève dans sa classe actuelle.',
      );
    }
    const req = body as EnrollmentUpdate;
    enr.classroom_id = req.classroom_id;
    return { data: buildEnrollment(enr.id) } as T;
  }

  const enrDeactivateMatch = path.match(/^\/enrollments\/(\d+)\/deactivate$/);
  if (method === 'POST' && enrDeactivateMatch) {
    assertRole(user, ['admin']);
    const enr = store.enrollments.find((e) => e.id === Number(enrDeactivateMatch[1]));
    if (!enr) throw new ApiClientError(404, 'NOT_FOUND', 'Inscription introuvable.');
    const req = body as DeactivateRequest;
    enr.status = 'inactive';
    enr.inactive_reason = req.reason;
    enr.status_changed_at = new Date().toISOString();
    for (const g of store.grades) {
      if (g.enrollment_id === enr.id) {
        const a = store.assessments.find((as) => as.id === g.assessment_id);
        if (a && a.status !== 'confirmed') {
          g.needs_review = true;
        }
      }
    }
    return { data: buildEnrollment(enr.id) } as T;
  }

  const enrReactivateMatch = path.match(/^\/enrollments\/(\d+)\/reactivate$/);
  if (method === 'POST' && enrReactivateMatch) {
    assertRole(user, ['admin']);
    const enr = store.enrollments.find((e) => e.id === Number(enrReactivateMatch[1]));
    if (!enr) throw new ApiClientError(404, 'NOT_FOUND', 'Inscription introuvable.');
    enr.status = 'active';
    enr.inactive_reason = null;
    enr.status_changed_at = new Date().toISOString();
    return { data: buildEnrollment(enr.id) } as T;
  }

  if (method === 'POST' && path === '/imports/students') {
    assertRole(user, ['admin']);
    const form = body as FormData;
    const dryRun = String(form.get('dry_run')) === 'true';
    const file = form.get('file');
    if (!(file instanceof File)) {
      throw new ApiClientError(422, 'VALIDATION_ERROR', 'Veuillez sélectionner un fichier CSV ou Excel.');
    }
    const report: ImportReport = {
      dry_run: dryRun,
      created: 12,
      updated: 2,
      skipped: 1,
      errors: [
        {
          row: 15,
          field: 'parent_phone',
          message: 'Numéro de téléphone invalide (format +229 attendu).',
        },
      ],
    };
    return { data: report } as T;
  }

  // ---------- P2/P3 FRONTEND MODULES (ABSENCES, ANNOUNCEMENTS, ACTIVITY LOG) ----------
  if (method === 'GET' && path === '/attendance') {
    let list = [...store.attendance];
    if (user.role === 'parent') {
      const myChildIds = new Set(
        store.guardians.filter((g) => g.user_id === user.id).map((g) => g.student_id),
      );
      list = list.filter((r) => myChildIds.has(r.student_id) && r.status === 'validated');
    }
    if (query.status) {
      list = list.filter((r) => r.status === String(query.status));
    }
    if (query.student_id) {
      list = list.filter((r) => r.student_id === Number(query.student_id));
    }
    return { data: list } as T;
  }

  if (method === 'POST' && path === '/attendance') {
    assertRole(user, ['teacher', 'admin']);
    const req = body as {
      student_id: number;
      classroom_id: number;
      date: string;
      type: 'absence' | 'retard';
      reason?: string | null;
    };
    const st = store.students.find((s) => s.id === req.student_id);
    const cr = store.classrooms.find((c) => c.id === req.classroom_id);
    if (!st || !cr) throw new ApiClientError(404, 'NOT_FOUND', 'Élève ou classe introuvable.');
    const record: AttendanceRecord = {
      id: nextId(),
      student_id: st.id,
      student_name: `${st.first_name} ${st.last_name}`,
      classroom_id: cr.id,
      classroom_name: cr.name,
      date: req.date,
      type: req.type,
      reason: req.reason?.trim() || null,
      status: user.role === 'admin' ? 'validated' : 'pending',
      recorded_by: `${user.first_name} ${user.last_name}`,
      created_at: new Date().toISOString(),
    };
    store.attendance.unshift(record);
    return { data: record } as T;
  }

  const attendanceValidateMatch = path.match(/^\/attendance\/(\d+)\/validate$/);
  if (method === 'POST' && attendanceValidateMatch) {
    assertRole(user, ['admin']);
    const rec = store.attendance.find((r) => r.id === Number(attendanceValidateMatch[1]));
    if (!rec) throw new ApiClientError(404, 'NOT_FOUND', 'Enregistrement introuvable.');
    rec.status = 'validated';
    logActivity(user, 'Validation absence/retard', rec.student_name, `${rec.type} du ${rec.date}`);
    return { data: rec } as T;
  }

  if (method === 'GET' && path === '/announcements') {
    let list = [...store.announcements];
    if (user.role === 'parent') {
      list = list.filter((a) => a.audience === 'all' || a.audience === 'parents');
    } else if (user.role === 'teacher') {
      list = list.filter((a) => a.audience === 'all' || a.audience === 'teachers');
    }
    return { data: list } as T;
  }

  if (method === 'POST' && path === '/announcements') {
    assertRole(user, ['admin']);
    const req = body as { title: string; summary: string; body: string; audience: Announcement['audience'] };
    const created: Announcement = {
      id: nextId(),
      title: req.title.trim(),
      summary: req.summary.trim(),
      body: req.body.trim(),
      audience: req.audience,
      published_at: new Date().toISOString(),
      author_name: `${user.first_name} ${user.last_name} (Direction)`,
      is_new: true,
    };
    store.announcements.unshift(created);
    logActivity(user, 'Publication annonce', created.title, `Public : ${created.audience}`);
    return { data: created } as T;
  }

  if (method === 'GET' && path === '/activity-logs') {
    assertRole(user, ['admin']);
    let logs: ActivityLogEntry[] = [...store.activityLogs];
    if (query.q) {
      const q = String(query.q).toLowerCase();
      logs = logs.filter((l) =>
        `${l.actor_name} ${l.action} ${l.target} ${l.details}`.toLowerCase().includes(q),
      );
    }
    return { data: logs } as T;
  }

  throw new ApiClientError(404, 'NOT_FOUND', `Route mock non trouvée : ${method} ${path}`);
}
