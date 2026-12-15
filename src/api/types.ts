export type Role = 'admin' | 'teacher' | 'parent';
export type UserStatus = 'active' | 'suspended';
export type PeriodStatus = 'upcoming' | 'open' | 'closed';
export type AcademicYearStatus = 'draft' | 'active' | 'closed';
export type EnrollmentStatus = 'active' | 'inactive' | 'withdrawn' | 'completed';
export type EnrollmentOutcome = 'promoted' | 'repeated' | 'graduated' | 'left';
export type InactiveReason = 'absent_at_start' | 'left_school' | 'transferred' | 'other';
export type StudentStatus = 'active' | 'inactive' | 'former';
export type StudentSex = 'F' | 'M';
export type GuardianRelationship = 'father' | 'mother' | 'guardian' | 'other';
export type AssessmentType = 'interrogation' | 'devoir' | 'composition';
export type AssessmentStatus = 'draft' | 'submitted' | 'confirmed';
export type NotificationType = 'grade_confirmed' | 'assessment_submitted' | 'student_deactivated';

export type ErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'CONFLICT'
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_SUSPENDED'
  | 'ENROLLMENT_NOT_ACTIVE'
  | 'ASSESSMENT_LOCKED'
  | 'ASSESSMENT_INCOMPLETE'
  | 'PERIOD_CLOSED'
  | 'YEAR_NOT_ACTIVE'
  | 'TOO_MANY_REQUESTS'
  | 'MUST_CHANGE_PASSWORD'
  | 'SERVER_ERROR';

export interface ApiErrorPayload {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown> | null;
  };
}

export interface PaginationMeta {
  page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface DataResponse<T> {
  data: T;
}

export interface UserRef {
  id: number;
  first_name: string;
  last_name: string;
}

export interface User extends UserRef {
  login: string;
  email: string | null;
  phone: string | null;
  role: Role;
  status: UserStatus;
  must_change_password: boolean;
  created_at: string;
}

export interface UserInput {
  first_name: string;
  last_name: string;
  email?: string | null;
  phone?: string | null;
  role: Role;
}

export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  email?: string | null;
  phone?: string | null;
  role?: Role;
}

export interface TemporaryPassword {
  temporary_password: string;
}

export type CreatedUserResponse = User & TemporaryPassword;

export interface LoginRequest {
  login: string;
  password: string;
  device_name?: string;
}

export interface LoginResponse {
  token: string;
  token_type: 'Bearer';
  user: User;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
  new_password_confirmation: string;
}

export interface SchoolHighlight {
  title: string;
  text: string;
}

export interface SchoolKeyFigure {
  label: string;
  value: string;
}

export interface SchoolContact {
  address: string | null;
  phones: string[];
  email: string | null;
  opening_hours: string | null;
}

export interface School {
  name: string;
  slogan: string | null;
  about: string[];
  highlights: SchoolHighlight[];
  key_figures: SchoolKeyFigure[];
  contact: SchoolContact;
  logo_url?: string | null;
  hero_image_url?: string | null;
  levels?: string[];
  updated_at?: string;
}

export interface Level {
  id: number;
  code: string;
  name: string;
  order: number;
}

export interface Period {
  id: number;
  academic_year_id: number;
  name: string;
  order: number;
  starts_on: string;
  ends_on: string;
  status: PeriodStatus;
}

export interface PeriodInput {
  name?: string;
  starts_on?: string;
  ends_on?: string;
  status?: PeriodStatus;
}

export interface AcademicYear {
  id: number;
  label: string;
  starts_on: string;
  ends_on: string;
  status: AcademicYearStatus;
  periods: Period[];
}

export interface AcademicYearInput {
  label: string;
  starts_on: string;
  ends_on: string;
}

export interface YearRef {
  id: number;
  label: string;
}

export interface Subject {
  id: number;
  name: string;
  code: string;
}

export interface SubjectInput {
  name: string;
  code: string;
}

export interface ClassroomRef {
  id: number;
  name: string;
  academic_year_id: number;
  level: Level;
}

export interface ClassroomSubjectItem {
  subject: Subject;
  coefficient: number;
}

export interface Classroom extends ClassroomRef {
  students_count?: number;
  subjects?: ClassroomSubjectItem[];
}

export interface ClassroomInput {
  academic_year_id: number;
  level_id: number;
  name: string;
}

export interface ClassroomSubjectsInput {
  subjects: Array<{
    subject_id: number;
    coefficient: number;
  }>;
}

export interface TeachingAssignment {
  id: number;
  teacher: UserRef;
  classroom: ClassroomRef;
  subject: Subject;
}

export interface TeachingAssignmentInput {
  teacher_id: number;
  classroom_id: number;
  subject_id: number;
}

export interface Enrollment {
  id: number;
  student_id: number;
  academic_year: YearRef;
  classroom: ClassroomRef;
  status: EnrollmentStatus;
  outcome?: EnrollmentOutcome | null;
  inactive_reason?: InactiveReason | null;
  status_changed_at?: string | null;
}

export interface EnrollmentInput {
  student_id: number;
  academic_year_id: number;
  classroom_id: number;
}

export interface EnrollmentUpdate {
  classroom_id: number;
}

export interface DeactivateRequest {
  reason: InactiveReason;
  note?: string | null;
}

export interface StudentRef {
  id: number;
  first_name: string;
  last_name: string;
  matricule: string;
  photo_url?: string | null;
}

export interface Student extends StudentRef {
  birth_date: string;
  sex: StudentSex;
  status: StudentStatus;
  current_enrollment?: Enrollment | null;
}

export interface StudentInput {
  first_name: string;
  last_name: string;
  birth_date: string;
  sex: StudentSex;
  matricule?: string | null;
  classroom_id?: number | null;
}

export interface Guardian {
  user: UserRef & {
    phone: string | null;
    email: string | null;
  };
  relationship: GuardianRelationship;
}

export interface StudentDetail extends Student {
  guardians: Guardian[];
  enrollments: Enrollment[];
}

export interface GuardiansInput {
  guardians: Array<{
    user_id: number;
    relationship: GuardianRelationship;
  }>;
}

export interface GradeInput {
  enrollment_id: number;
  value?: number | null;
  is_absent?: boolean;
  comment?: string | null;
}

export interface GradesBulkRequest {
  version: number;
  grades: GradeInput[];
}

export interface GradeValue {
  value: number | null;
  is_absent: boolean;
  comment?: string | null;
  needs_review: boolean;
}

export interface GradeRow {
  enrollment_id: number;
  student: StudentRef;
  enrollment_status: EnrollmentStatus;
  grade?: GradeValue | null;
}

export interface Assessment {
  id: number;
  classroom: {
    id: number;
    name: string;
  };
  subject: Subject;
  period: {
    id: number;
    name: string;
    order: number;
  };
  teacher: UserRef;
  type: AssessmentType;
  title: string;
  date: string;
  status: AssessmentStatus;
  submitted_at?: string | null;
  confirmed_at?: string | null;
  version: number;
  progress: {
    filled: number;
    expected: number;
  };
}

export interface AssessmentDetail extends Assessment {
  rows: GradeRow[];
}

export interface AssessmentInput {
  classroom_id: number;
  subject_id: number;
  period_id: number;
  type: AssessmentType;
  title: string;
  date: string;
}

export interface AssessmentUpdate {
  type?: AssessmentType;
  title?: string;
  date?: string;
}

export interface VersionRequest {
  version: number;
}

export interface ReopenRequest {
  reason: string;
}

export interface NotificationItem {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown>;
  read_at?: string | null;
  created_at: string;
}

export interface NotificationsResponse {
  data: NotificationItem[];
  meta: PaginationMeta & {
    unread_count: number;
  };
}

export interface ChildSummary {
  student: Student;
  enrollment: Enrollment;
  unread_count: number;
  available_years: YearRef[];
}

export interface ChildSubjectGradeItem {
  assessment_id: number;
  type: AssessmentType;
  title: string;
  date: string;
  value: number | null;
  is_absent: boolean;
  max: number;
  is_new: boolean;
}

export interface ChildSubjectSummary {
  subject: Subject;
  coefficient: number;
  average: number | null;
  grades: ChildSubjectGradeItem[];
}

export interface BulletinClassStats {
  rank: number | null;
  total_students: number;
  ranked_students: number;
  class_average: number | null;
  highest_average: number | null;
  lowest_average: number | null;
}

export interface ChildGrades {
  student: StudentRef;
  classroom_name?: string;
  academic_year_label?: string;
  period: Period;
  subjects: ChildSubjectSummary[];
  overall_average: number | null;
  is_provisional: boolean;
  class_stats?: BulletinClassStats;
}

export interface TeachingAssignmentOverview {
  id: number;
  classroom: ClassroomRef;
  subject: Subject;
  students_count: number;
  assessments: {
    draft: number;
    submitted: number;
    confirmed: number;
  };
}

export interface TeachingOverview {
  academic_year: YearRef;
  current_period?: Period | null;
  assignments: TeachingAssignmentOverview[];
}

export interface PromotionPreviewItem {
  enrollment_id: number;
  student: StudentRef;
  from_classroom: {
    id: number;
    name: string;
  };
  enrollment_status: EnrollmentStatus;
  proposed_outcome: EnrollmentOutcome;
  proposed_level?: Level | null;
  needs_attention: boolean;
}

export interface PromotionSummary {
  promoted: number;
  repeated: number;
  graduated: number;
  left: number;
}

export interface PromotionPreview {
  from_year: YearRef;
  items: PromotionPreviewItem[];
  summary: PromotionSummary;
}

export interface PromotionApplyRequest {
  to_academic_year_id: number;
  decisions: Array<{
    enrollment_id: number;
    outcome: EnrollmentOutcome;
    target_classroom_id?: number | null;
  }>;
}

export interface PromotionApplyResult {
  created_enrollments: number;
  summary: PromotionSummary;
}

export interface CloneStructureRequest {
  source_academic_year_id: number;
  copy_teaching_assignments?: boolean;
}

export interface DashboardAdmin {
  assessments_to_confirm: number;
  students_active: number;
  students_inactive: number;
  classrooms: number;
  current_period?: Period | null;
}

export interface ImportReportError {
  row: number;
  field?: string | null;
  message: string;
}

export interface ImportReport {
  dry_run: boolean;
  created: number;
  updated: number;
  skipped: number;
  errors: ImportReportError[];
}

/* Modules P2/P3 côté front (en attente de spécification API dédiée §4.13) */
export type AttendanceType = 'absence' | 'retard';
export type AttendanceStatus = 'pending' | 'validated';

export interface AttendanceRecord {
  id: number;
  student_id: number;
  student_name: string;
  classroom_id: number;
  classroom_name: string;
  date: string;
  type: AttendanceType;
  reason: string | null;
  status: AttendanceStatus;
  recorded_by: string;
  created_at: string;
}

export interface Announcement {
  id: number;
  title: string;
  summary: string;
  body: string;
  audience: 'all' | 'parents' | 'teachers';
  published_at: string;
  author_name: string;
  is_new?: boolean;
}

export interface ActivityLogEntry {
  id: number;
  actor_name: string;
  actor_role: Role;
  action: string;
  target: string;
  details: string;
  created_at: string;
}
