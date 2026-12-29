export type Role = 'SUPER_ADMIN' | 'PARENT';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type TuitionMode = 'ONLINE' | 'OFFLINE' | 'BOTH';
export type PricePeriod = 'HOURLY' | 'WEEKLY' | 'MONTHLY';
export type Board = 'CBSE' | 'ICSE' | 'STATE_BOARD' | 'OTHER';
export type BookingStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'CONTACTED'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'COMPLETED'
  | 'CANCELLED';
export type ApplicationStatus = 'PENDING' | 'REVIEWED' | 'ACCEPTED' | 'REJECTED';

export type StudentNeed = {
  id: string;
  refCode: string;
  classId: string;
  className: string;
  board: Board | string;
  preferredMode: TuitionMode | string;
  city: string;
  locality: string;
  subjects?: string[];
  subjectNote?: string | null;
  postedAt: string;
  applicationsCount: number;
};

export type TeacherDirectoryItem = {
  id: string;
  name: string;
  photoUrl?: string | null;
  qualification: string;
  experienceYears: number;
  bio?: string;
  city: string;
  localities: string[];
  mode: TuitionMode | string;
  verified: boolean;
  offerings: { schoolClass: { name: string }; subject: { name: string }; board: string }[];
  prices: { id?: string; amount: number; period: string; mode?: string }[];
};
