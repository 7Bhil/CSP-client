import { apiRequest } from './client';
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
  ClassroomSubjectsInput,
  CloneStructureRequest,
  CreatedUserResponse,
  DashboardAdmin,
  DataResponse,
  DeactivateRequest,
  Enrollment,
  EnrollmentInput,
  EnrollmentUpdate,
  GradesBulkRequest,
  GuardiansInput,
  ImportReport,
  Level,
  LoginRequest,
  LoginResponse,
  NotificationsResponse,
  PaginatedResponse,
  Period,
  PeriodInput,
  PromotionApplyRequest,
  PromotionApplyResult,
  PromotionPreview,
  ReopenRequest,
  School,
  Student,
  StudentDetail,
  StudentInput,
  Subject,
  SubjectInput,
  TeachingAssignment,
  TeachingAssignmentInput,
  TeachingOverview,
  TemporaryPassword,
  User,
  UserInput,
  UserUpdate,
  VersionRequest,
} from './types';

export const api = {
  // Public
  getPublicSchool: () => apiRequest<DataResponse<School>>('/public/school').then((r) => r.data),

  // Auth
  login: (payload: LoginRequest) =>
    apiRequest<DataResponse<LoginResponse>>('/auth/login', { method: 'POST', body: payload }).then(
      (r) => r.data,
    ),
  logout: () => apiRequest<void>('/auth/logout', { method: 'POST' }),
  logoutAll: () => apiRequest<void>('/auth/logout-all', { method: 'POST' }),
  me: () => apiRequest<DataResponse<User>>('/auth/me').then((r) => r.data),
  changePassword: (payload: ChangePasswordRequest) =>
    apiRequest<void>('/auth/change-password', { method: 'POST', body: payload }),

  // Notifications
  getNotifications: (params?: { unread?: boolean; page?: number; per_page?: number }) =>
    apiRequest<NotificationsResponse>('/notifications', { query: params }),
  getUnreadCount: () =>
    apiRequest<DataResponse<{ count: number }>>('/notifications/unread-count').then((r) => r.data),
  markNotificationRead: (id: number) =>
    apiRequest<void>(`/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () => apiRequest<void>('/notifications/read-all', { method: 'POST' }),

  // Parent
  getMyChildren: () =>
    apiRequest<DataResponse<ChildSummary[]>>('/me/children').then((r) => r.data),
  getChildGrades: (studentId: number, params?: { period_id?: number; academic_year_id?: number }) =>
    apiRequest<DataResponse<ChildGrades>>(`/children/${studentId}/grades`, { query: params }).then(
      (r) => r.data,
    ),
  markChildSeen: (studentId: number) =>
    apiRequest<void>(`/children/${studentId}/seen`, { method: 'POST' }),

  // Teacher
  getMyTeaching: () =>
    apiRequest<DataResponse<TeachingOverview>>('/me/teaching').then((r) => r.data),

  // Assessments
  getAssessments: (params?: {
    classroom_id?: number;
    subject_id?: number;
    period_id?: number;
    teacher_id?: number;
    status?: string;
    page?: number;
    per_page?: number;
  }) => apiRequest<PaginatedResponse<Assessment>>('/assessments', { query: params }),
  createAssessment: (payload: AssessmentInput) =>
    apiRequest<DataResponse<Assessment>>('/assessments', { method: 'POST', body: payload }).then(
      (r) => r.data,
    ),
  getAssessment: (id: number) =>
    apiRequest<DataResponse<AssessmentDetail>>(`/assessments/${id}`).then((r) => r.data),
  updateAssessment: (id: number, payload: AssessmentUpdate) =>
    apiRequest<DataResponse<Assessment>>(`/assessments/${id}`, {
      method: 'PATCH',
      body: payload,
    }).then((r) => r.data),
  deleteAssessment: (id: number) => apiRequest<void>(`/assessments/${id}`, { method: 'DELETE' }),
  saveGrades: (id: number, payload: GradesBulkRequest) =>
    apiRequest<DataResponse<AssessmentDetail>>(`/assessments/${id}/grades`, {
      method: 'PUT',
      body: payload,
    }).then((r) => r.data),
  submitAssessment: (id: number, payload: VersionRequest) =>
    apiRequest<DataResponse<Assessment>>(`/assessments/${id}/submit`, {
      method: 'POST',
      body: payload,
    }).then((r) => r.data),
  confirmAssessment: (id: number, payload: VersionRequest) =>
    apiRequest<DataResponse<Assessment>>(`/assessments/${id}/confirm`, {
      method: 'POST',
      body: payload,
    }).then((r) => r.data),
  reopenAssessment: (id: number, payload: ReopenRequest) =>
    apiRequest<DataResponse<Assessment>>(`/assessments/${id}/reopen`, {
      method: 'POST',
      body: payload,
    }).then((r) => r.data),

  // Admin Dashboard & School
  getAdminDashboard: () =>
    apiRequest<DataResponse<DashboardAdmin>>('/admin/dashboard').then((r) => r.data),
  updateSchool: (payload: School) =>
    apiRequest<DataResponse<School>>('/school', { method: 'PUT', body: payload }).then((r) => r.data),
  uploadSchoolImage: (type: 'logo' | 'hero', file: File) => {
    const form = new FormData();
    form.append('type', type);
    form.append('file', file);
    return apiRequest<DataResponse<School>>('/school/images', {
      method: 'POST',
      body: form,
      isFormData: true,
    }).then((r) => r.data);
  },

  // Academic years & periods
  getLevels: () => apiRequest<DataResponse<Level[]>>('/levels').then((r) => r.data),
  getAcademicYears: () =>
    apiRequest<DataResponse<AcademicYear[]>>('/academic-years').then((r) => r.data),
  createAcademicYear: (payload: AcademicYearInput) =>
    apiRequest<DataResponse<AcademicYear>>('/academic-years', {
      method: 'POST',
      body: payload,
    }).then((r) => r.data),
  activateAcademicYear: (id: number) =>
    apiRequest<DataResponse<AcademicYear>>(`/academic-years/${id}/activate`, {
      method: 'POST',
    }).then((r) => r.data),
  cloneStructure: (id: number, payload: CloneStructureRequest) =>
    apiRequest<DataResponse<AcademicYear>>(`/academic-years/${id}/clone-structure`, {
      method: 'POST',
      body: payload,
    }).then((r) => r.data),
  getPromotionPreview: (id: number) =>
    apiRequest<DataResponse<PromotionPreview>>(`/academic-years/${id}/promotion/preview`).then(
      (r) => r.data,
    ),
  applyPromotion: (id: number, payload: PromotionApplyRequest) =>
    apiRequest<DataResponse<PromotionApplyResult>>(`/academic-years/${id}/promotion/apply`, {
      method: 'POST',
      body: payload,
    }).then((r) => r.data),
  updatePeriod: (id: number, payload: PeriodInput) =>
    apiRequest<DataResponse<Period>>(`/periods/${id}`, { method: 'PATCH', body: payload }).then(
      (r) => r.data,
    ),

  // Classrooms, subjects & assignments
  getClassrooms: (params?: { academic_year_id?: number; page?: number; per_page?: number }) =>
    apiRequest<PaginatedResponse<Classroom>>('/classrooms', { query: params }),
  createClassroom: (payload: ClassroomInput) =>
    apiRequest<DataResponse<Classroom>>('/classrooms', { method: 'POST', body: payload }).then(
      (r) => r.data,
    ),
  setClassroomSubjects: (id: number, payload: ClassroomSubjectsInput) =>
    apiRequest<DataResponse<Classroom>>(`/classrooms/${id}/subjects`, {
      method: 'PUT',
      body: payload,
    }).then((r) => r.data),
  getClassroomBulletins: (id: number, params?: { period_id?: number }) =>
    apiRequest<DataResponse<ChildGrades[]>>(`/classrooms/${id}/bulletins`, { query: params }).then(
      (r) => r.data,
    ),
  getSubjects: () => apiRequest<DataResponse<Subject[]>>('/subjects').then((r) => r.data),
  createSubject: (payload: SubjectInput) =>
    apiRequest<DataResponse<Subject>>('/subjects', { method: 'POST', body: payload }).then(
      (r) => r.data,
    ),
  getTeachingAssignments: (params?: { teacher_id?: number; classroom_id?: number }) =>
    apiRequest<PaginatedResponse<TeachingAssignment>>('/teaching-assignments', { query: params }),
  createTeachingAssignment: (payload: TeachingAssignmentInput) =>
    apiRequest<DataResponse<TeachingAssignment>>('/teaching-assignments', {
      method: 'POST',
      body: payload,
    }).then((r) => r.data),
  deleteTeachingAssignment: (id: number) =>
    apiRequest<void>(`/teaching-assignments/${id}`, { method: 'DELETE' }),

  // Users
  getUsers: (params?: { role?: string; status?: string; q?: string; page?: number; per_page?: number }) =>
    apiRequest<PaginatedResponse<User>>('/users', { query: params }),
  createUser: (payload: UserInput) =>
    apiRequest<DataResponse<CreatedUserResponse>>('/users', { method: 'POST', body: payload }).then(
      (r) => r.data,
    ),
  updateUser: (id: number, payload: UserUpdate) =>
    apiRequest<DataResponse<User>>(`/users/${id}`, { method: 'PATCH', body: payload }).then(
      (r) => r.data,
    ),
  resetUserPassword: (id: number) =>
    apiRequest<DataResponse<TemporaryPassword>>(`/users/${id}/reset-password`, {
      method: 'POST',
    }).then((r) => r.data),
  suspendUser: (id: number) =>
    apiRequest<DataResponse<User>>(`/users/${id}/suspend`, { method: 'POST' }).then((r) => r.data),
  reactivateUser: (id: number) =>
    apiRequest<DataResponse<User>>(`/users/${id}/reactivate`, { method: 'POST' }).then(
      (r) => r.data,
    ),

  // Students & Enrollments & Import
  getStudents: (params?: { q?: string; status?: string; classroom_id?: number }) =>
    apiRequest<PaginatedResponse<Student>>('/students', { query: params }),
  createStudent: (payload: StudentInput) =>
    apiRequest<DataResponse<Student>>('/students', { method: 'POST', body: payload }).then(
      (r) => r.data,
    ),
  getStudent: (id: number) =>
    apiRequest<DataResponse<StudentDetail>>(`/students/${id}`).then((r) => r.data),
  setStudentGuardians: (id: number, payload: GuardiansInput) =>
    apiRequest<DataResponse<StudentDetail>>(`/students/${id}/guardians`, {
      method: 'PUT',
      body: payload,
    }).then((r) => r.data),
  createEnrollment: (payload: EnrollmentInput) =>
    apiRequest<DataResponse<Enrollment>>('/enrollments', { method: 'POST', body: payload }).then(
      (r) => r.data,
    ),
  changeEnrollmentClassroom: (id: number, payload: EnrollmentUpdate) =>
    apiRequest<DataResponse<Enrollment>>(`/enrollments/${id}`, {
      method: 'PATCH',
      body: payload,
    }).then((r) => r.data),
  deactivateEnrollment: (id: number, payload: DeactivateRequest) =>
    apiRequest<DataResponse<Enrollment>>(`/enrollments/${id}/deactivate`, {
      method: 'POST',
      body: payload,
    }).then((r) => r.data),
  reactivateEnrollment: (id: number) =>
    apiRequest<DataResponse<Enrollment>>(`/enrollments/${id}/reactivate`, { method: 'POST' }).then(
      (r) => r.data,
    ),
  importStudents: (file: File, dryRun: boolean) => {
    const form = new FormData();
    form.append('file', file);
    form.append('dry_run', String(dryRun));
    return apiRequest<DataResponse<ImportReport>>('/imports/students', {
      method: 'POST',
      body: form,
      isFormData: true,
    }).then((r) => r.data);
  },

  // P2/P3 Frontend modules
  getAttendance: (params?: { status?: string; student_id?: number }) =>
    apiRequest<DataResponse<AttendanceRecord[]>>('/attendance', { query: params }).then(
      (r) => r.data,
    ),
  createAttendance: (payload: {
    student_id: number;
    classroom_id: number;
    date: string;
    type: 'absence' | 'retard';
    reason?: string | null;
  }) =>
    apiRequest<DataResponse<AttendanceRecord>>('/attendance', {
      method: 'POST',
      body: payload,
    }).then((r) => r.data),
  validateAttendance: (id: number) =>
    apiRequest<DataResponse<AttendanceRecord>>(`/attendance/${id}/validate`, {
      method: 'POST',
    }).then((r) => r.data),
  getAnnouncements: () =>
    apiRequest<DataResponse<Announcement[]>>('/announcements').then((r) => r.data),
  createAnnouncement: (payload: {
    title: string;
    summary: string;
    body: string;
    audience: Announcement['audience'];
  }) =>
    apiRequest<DataResponse<Announcement>>('/announcements', {
      method: 'POST',
      body: payload,
    }).then((r) => r.data),
  getActivityLogs: (q?: string) =>
    apiRequest<DataResponse<ActivityLogEntry[]>>('/activity-logs', { query: { q } }).then(
      (r) => r.data,
    ),
};
