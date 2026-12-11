import type {
  AcademicYear,
  ActivityLogEntry,
  Announcement,
  AssessmentStatus,
  AssessmentType,
  AttendanceRecord,
  EnrollmentStatus,
  GuardianRelationship,
  InactiveReason,
  Level,
  NotificationItem,
  Role,
  School,
  StudentSex,
  Subject,
  User,
} from './types';

export interface MockUserRecord extends User {
  password: string;
}

export interface MockClassroomRecord {
  id: number;
  academic_year_id: number;
  level_id: number;
  name: string;
  subjects: Array<{ subject_id: number; coefficient: number }>;
}

export interface MockTeachingAssignmentRecord {
  id: number;
  teacher_id: number;
  classroom_id: number;
  subject_id: number;
}

export interface MockStudentRecord {
  id: number;
  matricule: string;
  first_name: string;
  last_name: string;
  birth_date: string;
  sex: StudentSex;
  photo_url: string | null;
}

export interface MockGuardianRecord {
  student_id: number;
  user_id: number;
  relationship: GuardianRelationship;
}

export interface MockEnrollmentRecord {
  id: number;
  student_id: number;
  academic_year_id: number;
  classroom_id: number;
  status: EnrollmentStatus;
  outcome: 'promoted' | 'repeated' | 'graduated' | 'left' | null;
  inactive_reason: InactiveReason | null;
  status_changed_at: string | null;
}

export interface MockAssessmentRecord {
  id: number;
  classroom_id: number;
  subject_id: number;
  period_id: number;
  teacher_id: number;
  type: AssessmentType;
  title: string;
  date: string;
  status: AssessmentStatus;
  submitted_at: string | null;
  confirmed_at: string | null;
  version: number;
}

export interface MockGradeRecord {
  assessment_id: number;
  enrollment_id: number;
  value: number | null;
  is_absent: boolean;
  comment: string | null;
  needs_review: boolean;
}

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
  return {
    nextId: 500,
    school: {
      name: 'Complexe Scolaire Protestant',
      slogan: 'Rigueur, discipline et réussite scolaire au service des familles.',
      about: [
        'Le Complexe Scolaire Protestant accompagne les élèves de la 6ème à la 3ème dans un cadre structuré, exigeant et bienveillant.',
        'Notre portail numérique permet aux enseignants de saisir les évaluations avec précision, à la direction de contrôler les résultats, et aux parents de suivre la scolarité de leurs enfants depuis leur téléphone.',
      ],
      highlights: [
        {
          title: 'Suivi clair des notes',
          text: 'Chaque note publiée est vérifiée par l’administration avant d’être mise à disposition des familles.',
        },
        {
          title: 'Bulletins officiels A4',
          text: 'Consultez les moyennes trimestrielles, le rang et les appréciations, prêts à imprimer ou télécharger en PDF.',
        },
        {
          title: 'Pensé pour le mobile',
          text: 'Interface légère et installable sur téléphone, conçue pour rester rapide même sur connexion mobile modérée.',
        },
      ],
      key_figures: [
        { label: 'Niveaux', value: '6ème – 3ème' },
        { label: 'Élèves suivis', value: '420+' },
        { label: 'Taux de réussite BEPC', value: '94 %' },
        { label: 'Trimestres', value: '3 / an' },
      ],
      contact: {
        address: 'Cotonou, République du Bénin (adresse modifiable dans l’espace administration)',
        phones: ['+229 01 97 00 00 01', '+229 01 96 00 00 02'],
        email: 'contact@college-protestant.bj',
        opening_hours: 'Lundi – Vendredi : 07h30 – 17h30',
      },
      logo_url: '/logo-college.jpg',
      hero_image_url: '/hero-csp.webp',
      levels: ['6ème', '5ème', '4ème', '3ème'],
      updated_at: '2026-10-01T08:00:00Z',
    },
    users: [
      {
        id: 1,
        first_name: 'Samuel',
        last_name: 'KOUASSI',
        login: 'admin@csp.bj',
        email: 'admin@csp.bj',
        phone: '+22901000001',
        role: 'admin',
        status: 'active',
        must_change_password: false,
        created_at: '2026-09-01T08:00:00Z',
        password: 'password',
      },
      {
        id: 2,
        first_name: 'Clarisse',
        last_name: 'HOUNSOU',
        login: 'prof@csp.bj',
        email: 'prof@csp.bj',
        phone: '+22901000002',
        role: 'teacher',
        status: 'active',
        must_change_password: false,
        created_at: '2026-09-02T08:00:00Z',
        password: 'password',
      },
      {
        id: 3,
        first_name: 'Bernard',
        last_name: 'DOSSOU',
        login: 'dossou@csp.bj',
        email: 'dossou@csp.bj',
        phone: '+22901000003',
        role: 'teacher',
        status: 'active',
        must_change_password: false,
        created_at: '2026-09-02T09:00:00Z',
        password: 'password',
      },
      {
        id: 5,
        first_name: 'Marthe',
        last_name: 'SOSSOU',
        login: '+22901000005',
        email: 'marthe.sossou@example.bj',
        phone: '+22901000005',
        role: 'parent',
        status: 'active',
        must_change_password: false,
        created_at: '2026-09-10T08:00:00Z',
        password: 'password',
      },
      {
        id: 6,
        first_name: 'Éric',
        last_name: 'AGBO',
        login: '+22901000006',
        email: null,
        phone: '+22901000006',
        role: 'parent',
        status: 'active',
        must_change_password: true,
        created_at: '2026-09-12T08:00:00Z',
        password: 'password',
      },
    ],
    levels: [
      { id: 1, code: '6E', name: '6ème', order: 1 },
      { id: 2, code: '5E', name: '5ème', order: 2 },
      { id: 3, code: '4E', name: '4ème', order: 3 },
      { id: 4, code: '3E', name: '3ème', order: 4 },
    ],
    academicYears: [
      {
        id: 1,
        label: '2025-2026',
        starts_on: '2025-09-15',
        ends_on: '2026-06-30',
        status: 'closed',
        periods: [
          { id: 101, academic_year_id: 1, name: 'Trimestre 1', order: 1, starts_on: '2025-09-15', ends_on: '2025-12-20', status: 'closed' },
          { id: 102, academic_year_id: 1, name: 'Trimestre 2', order: 2, starts_on: '2026-01-05', ends_on: '2026-03-28', status: 'closed' },
          { id: 103, academic_year_id: 1, name: 'Trimestre 3', order: 3, starts_on: '2026-04-13', ends_on: '2026-06-30', status: 'closed' },
        ],
      },
      {
        id: 2,
        label: '2026-2027',
        starts_on: '2026-09-14',
        ends_on: '2027-06-25',
        status: 'active',
        periods: [
          { id: 201, academic_year_id: 2, name: 'Trimestre 1', order: 1, starts_on: '2026-09-14', ends_on: '2026-12-19', status: 'open' },
          { id: 202, academic_year_id: 2, name: 'Trimestre 2', order: 2, starts_on: '2027-01-04', ends_on: '2027-03-27', status: 'upcoming' },
          { id: 203, academic_year_id: 2, name: 'Trimestre 3', order: 3, starts_on: '2027-04-12', ends_on: '2027-06-25', status: 'upcoming' },
        ],
      },
    ],
    subjects: [
      { id: 1, name: 'Mathématiques', code: 'MATH' },
      { id: 2, name: 'Français', code: 'FR' },
      { id: 3, name: 'Physique-Chimie-Technologie', code: 'PCT' },
      { id: 4, name: 'Sciences de la Vie et de la Terre', code: 'SVT' },
      { id: 5, name: 'Anglais', code: 'ANG' },
      { id: 6, name: 'Histoire-Géographie', code: 'HG' },
    ],
    classrooms: [
      {
        id: 11,
        academic_year_id: 2,
        level_id: 1,
        name: '6ème A',
        subjects: [
          { subject_id: 1, coefficient: 3 },
          { subject_id: 2, coefficient: 3 },
          { subject_id: 4, coefficient: 2 },
          { subject_id: 5, coefficient: 2 },
          { subject_id: 6, coefficient: 2 },
        ],
      },
      {
        id: 12,
        academic_year_id: 2,
        level_id: 3,
        name: '4ème B',
        subjects: [
          { subject_id: 1, coefficient: 3 },
          { subject_id: 2, coefficient: 3 },
          { subject_id: 3, coefficient: 2 },
          { subject_id: 4, coefficient: 2 },
          { subject_id: 5, coefficient: 2 },
        ],
      },
      {
        id: 13,
        academic_year_id: 2,
        level_id: 4,
        name: '3ème A',
        subjects: [
          { subject_id: 1, coefficient: 4 },
          { subject_id: 2, coefficient: 3 },
          { subject_id: 3, coefficient: 3 },
          { subject_id: 4, coefficient: 2 },
          { subject_id: 5, coefficient: 2 },
          { subject_id: 6, coefficient: 2 },
        ],
      },
    ],
    teachingAssignments: [
      { id: 1, teacher_id: 2, classroom_id: 13, subject_id: 1 },
      { id: 2, teacher_id: 2, classroom_id: 12, subject_id: 1 },
      { id: 3, teacher_id: 2, classroom_id: 11, subject_id: 1 },
      { id: 4, teacher_id: 3, classroom_id: 13, subject_id: 2 },
      { id: 5, teacher_id: 3, classroom_id: 11, subject_id: 2 },
    ],
    students: [
      { id: 101, matricule: 'CSP-2026-001', first_name: 'Aïcha', last_name: 'SOSSOU', birth_date: '2012-04-14', sex: 'F', photo_url: null },
      { id: 102, matricule: 'CSP-2026-002', first_name: 'Kévin', last_name: 'SOSSOU', birth_date: '2015-08-22', sex: 'M', photo_url: null },
      { id: 103, matricule: 'CSP-2026-003', first_name: 'Nadège', last_name: 'AGBO', birth_date: '2012-11-03', sex: 'F', photo_url: null },
      { id: 104, matricule: 'CSP-2026-004', first_name: 'Jules', last_name: 'GBAGUIDI', birth_date: '2012-01-19', sex: 'M', photo_url: null },
      { id: 105, matricule: 'CSP-2026-005', first_name: 'Prisca', last_name: 'ZINSOU', birth_date: '2013-06-27', sex: 'F', photo_url: null },
      { id: 106, matricule: 'CSP-2026-006', first_name: 'Roméo', last_name: 'TOSSA', birth_date: '2012-09-11', sex: 'M', photo_url: null },
    ],
    guardians: [
      { student_id: 101, user_id: 5, relationship: 'mother' },
      { student_id: 102, user_id: 5, relationship: 'mother' },
      { student_id: 103, user_id: 6, relationship: 'father' },
    ],
    enrollments: [
      { id: 301, student_id: 101, academic_year_id: 2, classroom_id: 13, status: 'active', outcome: null, inactive_reason: null, status_changed_at: null },
      { id: 302, student_id: 102, academic_year_id: 2, classroom_id: 11, status: 'active', outcome: null, inactive_reason: null, status_changed_at: null },
      { id: 303, student_id: 103, academic_year_id: 2, classroom_id: 13, status: 'active', outcome: null, inactive_reason: null, status_changed_at: null },
      { id: 304, student_id: 104, academic_year_id: 2, classroom_id: 13, status: 'active', outcome: null, inactive_reason: null, status_changed_at: null },
      { id: 305, student_id: 105, academic_year_id: 2, classroom_id: 12, status: 'active', outcome: null, inactive_reason: null, status_changed_at: null },
      { id: 306, student_id: 106, academic_year_id: 2, classroom_id: 13, status: 'inactive', outcome: null, inactive_reason: 'absent_at_start', status_changed_at: '2026-10-05T10:00:00Z' },
    ],
    assessments: [
      {
        id: 401,
        classroom_id: 13,
        subject_id: 1,
        period_id: 201,
        teacher_id: 2,
        type: 'devoir',
        title: 'Devoir surveillé n°1 — Calcul littéral',
        date: '2026-10-22',
        status: 'confirmed',
        submitted_at: '2026-10-24T16:15:00Z',
        confirmed_at: '2026-10-25T09:30:00Z',
        version: 3,
      },
      {
        id: 402,
        classroom_id: 13,
        subject_id: 2,
        period_id: 201,
        teacher_id: 3,
        type: 'interrogation',
        title: 'Interrogation écrite — Analyse de texte',
        date: '2026-11-04',
        status: 'confirmed',
        submitted_at: '2026-11-05T14:00:00Z',
        confirmed_at: '2026-11-06T08:15:00Z',
        version: 2,
      },
      {
        id: 403,
        classroom_id: 13,
        subject_id: 1,
        period_id: 201,
        teacher_id: 2,
        type: 'composition',
        title: 'Composition du 1er trimestre',
        date: '2026-12-03',
        status: 'submitted',
        submitted_at: '2026-12-06T17:40:00Z',
        confirmed_at: null,
        version: 2,
      },
      {
        id: 404,
        classroom_id: 11,
        subject_id: 1,
        period_id: 201,
        teacher_id: 2,
        type: 'devoir',
        title: 'Devoir n°1 — Fractions et géométrie',
        date: '2026-11-18',
        status: 'confirmed',
        submitted_at: '2026-11-19T12:00:00Z',
        confirmed_at: '2026-11-20T09:00:00Z',
        version: 2,
      },
      {
        id: 405,
        classroom_id: 12,
        subject_id: 1,
        period_id: 201,
        teacher_id: 2,
        type: 'interrogation',
        title: 'Interrogation n°2 — Théorème de Pythagore',
        date: '2026-12-08',
        status: 'draft',
        submitted_at: null,
        confirmed_at: null,
        version: 1,
      },
    ],
    grades: [
      // Assessment 401 (3ème A Math - confirmed)
      { assessment_id: 401, enrollment_id: 301, value: 15.75, is_absent: false, comment: 'Très bon raisonnement', needs_review: false },
      { assessment_id: 401, enrollment_id: 303, value: 13.5, is_absent: false, comment: 'Travail sérieux', needs_review: false },
      { assessment_id: 401, enrollment_id: 304, value: 11.25, is_absent: false, comment: 'Peut mieux rédiger', needs_review: false },
      // Assessment 402 (3ème A Français - confirmed)
      { assessment_id: 402, enrollment_id: 301, value: 14.5, is_absent: false, comment: 'Expression claire', needs_review: false },
      { assessment_id: 402, enrollment_id: 303, value: 16.25, is_absent: false, comment: 'Excellente analyse', needs_review: false },
      { assessment_id: 402, enrollment_id: 304, value: null, is_absent: true, comment: 'Absent justifié', needs_review: false },
      // Assessment 403 (3ème A Math - submitted, waiting admin confirmation)
      { assessment_id: 403, enrollment_id: 301, value: 16.5, is_absent: false, comment: 'Excellente progression', needs_review: false },
      { assessment_id: 403, enrollment_id: 303, value: 12.75, is_absent: false, comment: 'Bon effort', needs_review: false },
      { assessment_id: 403, enrollment_id: 304, value: 9.75, is_absent: false, comment: 'Revoir les équations', needs_review: false },
      // Assessment 404 (6ème A Math - confirmed)
      { assessment_id: 404, enrollment_id: 302, value: 17.25, is_absent: false, comment: 'Très appliqué', needs_review: false },
      // Assessment 405 (4ème B Math - draft)
      { assessment_id: 405, enrollment_id: 305, value: 13.25, is_absent: false, comment: null, needs_review: false },
    ],
    parentGradeViews: {},
    notifications: [
      {
        id: 1,
        user_id: 5,
        type: 'grade_confirmed',
        title: 'Nouvelle note en Mathématiques',
        body: 'Aïcha a une nouvelle note en Mathématiques (Devoir surveillé n°1 — Calcul littéral).',
        data: { student_id: 101, assessment_id: 401, subject_id: 1, period_id: 201 },
        read_at: null,
        created_at: '2026-10-25T09:30:00Z',
      },
      {
        id: 2,
        user_id: 5,
        type: 'grade_confirmed',
        title: 'Nouvelle note en Mathématiques',
        body: 'Kévin a une nouvelle note en Mathématiques (Devoir n°1 — Fractions et géométrie).',
        data: { student_id: 102, assessment_id: 404, subject_id: 1, period_id: 201 },
        read_at: null,
        created_at: '2026-11-20T09:00:00Z',
      },
      {
        id: 3,
        user_id: 1,
        type: 'assessment_submitted',
        title: 'Évaluation soumise à validation',
        body: 'Clarisse HOUNSOU a soumis « Composition du 1er trimestre » (3ème A · Mathématiques).',
        data: { assessment_id: 403, classroom_id: 13 },
        read_at: null,
        created_at: '2026-12-06T17:40:00Z',
      },
    ],
    attendance: [
      {
        id: 1,
        student_id: 101,
        student_name: 'Aïcha SOSSOU',
        classroom_id: 13,
        classroom_name: '3ème A',
        date: '2026-11-12',
        type: 'retard',
        reason: 'Retard de 10 minutes à la première heure',
        status: 'validated',
        recorded_by: 'Clarisse HOUNSOU',
        created_at: '2026-11-12T08:15:00Z',
      },
      {
        id: 2,
        student_id: 104,
        student_name: 'Jules GBAGUIDI',
        classroom_id: 13,
        classroom_name: '3ème A',
        date: '2026-11-04',
        type: 'absence',
        reason: 'Absence au cours de Français',
        status: 'pending',
        recorded_by: 'Bernard DOSSOU',
        created_at: '2026-11-04T10:05:00Z',
      },
    ],
    announcements: [
      {
        id: 1,
        title: 'Calendrier des compositions du 1er trimestre',
        summary: 'Les compositions se déroulent du 1er au 11 décembre 2026. Présence obligatoire 15 minutes avant chaque épreuve.',
        body: 'Chers parents,\n\nLes compositions du premier trimestre se déroulent du 1er au 11 décembre 2026 pour toutes les classes de la 6ème à la 3ème. Les bulletins trimestriels seront disponibles sur la plateforme dès la validation complète par le conseil de classe.\n\nLa Direction.',
        audience: 'all',
        published_at: '2026-11-25T09:00:00Z',
        author_name: 'Samuel KOUASSI (Direction)',
        is_new: true,
      },
      {
        id: 2,
        title: 'Réunion parents-professeurs de fin de trimestre',
        summary: 'Rencontre prévue le samedi 19 décembre 2026 de 08h30 à 12h30 dans la cour principale.',
        body: 'La direction convie l’ensemble des parents d’élèves à la rencontre trimestrielle le samedi 19 décembre 2026 à partir de 08h30. Ce sera l’occasion d’échanger avec les enseignants principaux sur la progression de chaque élève.',
        audience: 'parents',
        published_at: '2026-12-02T14:30:00Z',
        author_name: 'Samuel KOUASSI (Direction)',
        is_new: true,
      },
    ],
    activityLogs: [
      {
        id: 1,
        actor_name: 'Clarisse HOUNSOU',
        actor_role: 'teacher' as Role,
        action: 'Soumission évaluation',
        target: 'Composition du 1er trimestre (3ème A · Mathématiques)',
        details: '3 notes enregistrées, passage en statut submitted (v2).',
        created_at: '2026-12-06T17:40:00Z',
      },
      {
        id: 2,
        actor_name: 'Samuel KOUASSI',
        actor_role: 'admin' as Role,
        action: 'Confirmation évaluation',
        target: 'Devoir n°1 — Fractions et géométrie (6ème A · Mathématiques)',
        details: 'Statut confirmé et notifications créées pour les parents.',
        created_at: '2026-11-20T09:00:00Z',
      },
      {
        id: 3,
        actor_name: 'Samuel KOUASSI',
        actor_role: 'admin' as Role,
        action: 'Désactivation inscription',
        target: 'Roméo TOSSA (3ème A)',
        details: 'Motif : absent_at_start. Historique conservé.',
        created_at: '2026-10-05T10:00:00Z',
      },
    ],
  };
}
