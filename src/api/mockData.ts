import {
  CSP_DATA,
  type CspAssessmentSeed,
  type CspClassroomSeed,
  type CspEnrollmentSeed,
  type CspGradeSeed,
  type CspGuardianSeed,
  type CspStudentSeed,
  type CspTeachingAssignmentSeed,
  type CspUserSeed,
} from '@/data/cspData';
import type {
  AcademicYear,
  ActivityLogEntry,
  Announcement,
  AttendanceRecord,
  Level,
  NotificationItem,
  School,
  Subject,
} from './types';

export type MockUserRecord = CspUserSeed;
export type MockClassroomRecord = CspClassroomSeed;
export type MockTeachingAssignmentRecord = CspTeachingAssignmentSeed;
export type MockStudentRecord = CspStudentSeed;
export type MockGuardianRecord = CspGuardianSeed;
export type MockEnrollmentRecord = CspEnrollmentSeed;
export type MockAssessmentRecord = CspAssessmentSeed;
export type MockGradeRecord = CspGradeSeed;

export interface MockStore {
  school: School;
  users: MockUserRecord[];
  levels: Level[];
  academicYears: AcademicYear[];
  subjects: Subject[];
  classrooms: MockClassroomRecord[];
  teachingAssignments: MockTeachingAssignmentRecord[];
  students: MockStudentRecord[];
  guardians: MockGuardianRecord[];
  enrollments: MockEnrollmentRecord[];
  assessments: MockAssessmentRecord[];
  grades: MockGradeRecord[];
  parentGradeViews: Record<string, string>;
  notifications: Array<NotificationItem & { user_id: number }>;
  attendance: AttendanceRecord[];
  announcements: Announcement[];
  activityLogs: ActivityLogEntry[];
  nextId: number;
}

export function createInitialMockStore(): MockStore {
  return structuredClone({
    nextId: 500,
    school: CSP_DATA.school,
    users: CSP_DATA.users,
    levels: CSP_DATA.levels,
    academicYears: CSP_DATA.academicYears,
    subjects: CSP_DATA.subjects,
    classrooms: CSP_DATA.classrooms,
    teachingAssignments: CSP_DATA.teachingAssignments,
    students: CSP_DATA.students,
    guardians: CSP_DATA.guardians,
    enrollments: CSP_DATA.enrollments,
    assessments: CSP_DATA.assessments,
    grades: CSP_DATA.grades,
    parentGradeViews: {},
    notifications: CSP_DATA.notifications,
    attendance: CSP_DATA.attendance,
    announcements: CSP_DATA.announcements,
    activityLogs: CSP_DATA.activityLogs,
  });
}
