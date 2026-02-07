// File: frontend/types/dashboard.ts
// Type Definitions untuk Dashboard Statistics

export interface RecentLogin {
  student_name: string;
  email: string;
  login_time: string; // Format: "2 menit lalu", "1 jam lalu", dll
}

export interface DailyLogin {
  date: string; // Format: "Sen", "Sel", "Rab", dll
  count: number;
}

export interface DashboardStats {
  total_courses: number;
  total_students: number;
  recent_logins: RecentLogin[];
  daily_logins: DailyLogin[];
}