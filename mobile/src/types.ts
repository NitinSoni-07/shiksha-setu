export type Role = 'SUPER_ADMIN' | 'PARENT' | 'TEACHER';
export type TuitionMode = 'ONLINE' | 'OFFLINE' | 'BOTH';
export type Board = 'CBSE' | 'ICSE' | 'STATE_BOARD' | 'OTHER';
export type PricePeriod = 'HOURLY' | 'WEEKLY' | 'MONTHLY';

export type RefItem = {
  id: string;
  name: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string | null;
  mobile: string;
  role: Role;
  emailVerifiedAt?: string | null;
};

export type TeacherOffering = {
  classId: string;
  subjectId: string;
  board: Board;
  schoolClass?: { name: string };
  subject?: { name: string };
};

export type TuitionPrice = {
  id: string;
  classId: string;
  subjectId: string;
  period: PricePeriod;
  mode: TuitionMode;
  amount: number;
  schoolClass?: { name: string };
  subject?: { name: string };
};

export type TeacherSummary = {
  id: string;
  name: string;
  photoUrl: string | null;
  qualification: string;
  experienceYears: number;
  bio: string;
  city: string;
  localities: string[];
  mode: TuitionMode;
  verified: boolean;
  offerings: TeacherOffering[];
  prices: TuitionPrice[];
};

export type TeacherDetail = TeacherSummary & {
  qualifications: { id: string; institution: string; degree: string; year: number | null }[];
  reviews: { rating: number; comment: string | null; createdAt: string; parent: { name: string } }[];
};

export type StudentNeed = {
  id: string;
  refCode: string;
  classId: string;
  className: string;
  board: Board;
  preferredMode: TuitionMode;
  city: string;
  locality: string;
  subjects: string[];
  subjectNote: string | null;
  postedAt: string;
  applicationsCount: number;
};

export type ParentStudent = {
  id: string;
  name: string;
  classId: string;
  city: string;
  locality: string;
  board: Board;
  preferredMode: TuitionMode;
  schoolClass: { name: string };
  subjects: { subject: { id: string; name: string } }[];
};

export type ParentEnquiry = {
  id: string;
  status: string;
  quotedAmount: number | null;
  pricePeriod: PricePeriod | null;
  createdAt: string;
  teacher: { id: string; name: string };
  subject: { name: string } | null;
  schoolClass: { name: string } | null;
  student: { name: string };
  payments: { id: string; amount: number }[];
};

export type ParentDashboardData = {
  user: AuthUser;
  students: ParentStudent[];
  enquiries: ParentEnquiry[];
};

export type RootStackParamList = {
  MainTabs: undefined;
  TutorDetail: { id: string; name?: string };
  Login: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Tutors: { initialCity?: string; initialMode?: 'ONLINE' | 'OFFLINE'; initialSubjectId?: string } | undefined;
  Requests: undefined;
  Account: undefined;
};
