# File: backend_ai/app/services/dashboard_service.py
# Business Logic untuk Dashboard Statistics

from google.cloud.firestore_v1.client import Client
from datetime import datetime, timedelta
from typing import List, Dict
from app.schemas.dashboard import (
    DashboardStatsResponse,
    RecentLoginSchema,
    DailyLoginSchema
)


class DashboardService:
    """Service untuk mengelola logika dashboard statistics"""
    
    def __init__(self, db: Client):
        self.db = db
    
    
    def get_dashboard_stats(self) -> DashboardStatsResponse:
        """
        Mengambil semua statistik dashboard:
        - Total kursus
        - Total mahasiswa
        - Recent logins (5 terakhir)
        - Daily login counts (7 hari terakhir)
        """
        
        # 1. HITUNG TOTAL KURSUS
        courses_ref = self.db.collection('courses')
        total_courses = len(list(courses_ref.stream()))
        
        # 2. HITUNG TOTAL MAHASISWA (role = 'student')
        users_ref = self.db.collection('users').where('role', '==', 'student')
        total_students = len(list(users_ref.stream()))
        
        # 3. AMBIL RECENT LOGINS (5 Terakhir)
        recent_logins = self._get_recent_logins()
        
        # 4. HITUNG DAILY LOGINS (7 Hari Terakhir)
        daily_logins = self._get_daily_logins()
        
        return DashboardStatsResponse(
            total_courses=total_courses,
            total_students=total_students,
            recent_logins=recent_logins,
            daily_logins=daily_logins
        )
    
    
    def _get_recent_logins(self) -> List[RecentLoginSchema]:
        """Mengambil 5 login terakhir dari mahasiswa"""
        
        login_history_ref = (
            self.db.collection('login_history')
            .where('role', '==', 'student')
            .order_by('login_time', direction='DESCENDING')
            .limit(5)
        )
        
        recent_logins = []
        for doc in login_history_ref.stream():
            data = doc.to_dict()
            login_time = data.get('login_time')
            
            # Konversi Firestore Timestamp ke datetime
            if hasattr(login_time, 'timestamp'):
                login_time = datetime.fromtimestamp(login_time.timestamp())
            elif isinstance(login_time, str):
                login_time = datetime.fromisoformat(login_time.replace('Z', '+00:00'))
            
            # Hitung waktu relatif
            time_str = self._calculate_relative_time(login_time)
            
            recent_logins.append(RecentLoginSchema(
                student_name=data.get('full_name', 'Unknown'),
                email=data.get('email', ''),
                login_time=time_str
            ))
        
        return recent_logins
    
    
    def _get_daily_logins(self) -> List[DailyLoginSchema]:
        """Menghitung jumlah login per hari (7 hari terakhir)"""
        
        seven_days_ago = datetime.utcnow() - timedelta(days=6)
        
        # Ambil semua login dalam 7 hari terakhir
        login_history_ref = (
            self.db.collection('login_history')
            .where('login_time', '>=', seven_days_ago)
            .stream()
        )
        
        # Kelompokkan per tanggal
        login_counts: Dict[str, int] = {}
        for doc in login_history_ref:
            data = doc.to_dict()
            login_time = data.get('login_time')
            
            # Konversi ke datetime
            if hasattr(login_time, 'timestamp'):
                login_time = datetime.fromtimestamp(login_time.timestamp())
            elif isinstance(login_time, str):
                login_time = datetime.fromisoformat(login_time.replace('Z', '+00:00'))
            
            # Ambil tanggal saja (tanpa jam)
            date_key = login_time.date().isoformat()
            login_counts[date_key] = login_counts.get(date_key, 0) + 1
        
        # Generate 7 hari terakhir (bahkan jika tidak ada login)
        day_names = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]
        daily_logins = []
        
        for i in range(7):
            target_date = seven_days_ago + timedelta(days=i)
            date_key = target_date.date().isoformat()
            day_name = day_names[target_date.weekday()]
            
            daily_logins.append(DailyLoginSchema(
                date=day_name,
                count=login_counts.get(date_key, 0)
            ))
        
        return daily_logins
    
    
    @staticmethod
    def _calculate_relative_time(past_time: datetime) -> str:
        """Menghitung waktu relatif (2 menit lalu, 1 jam lalu, dll)"""
        
        time_diff = datetime.utcnow() - past_time
        seconds = time_diff.total_seconds()
        
        if seconds < 60:
            return "Baru saja"
        elif seconds < 3600:
            minutes = int(seconds / 60)
            return f"{minutes} menit lalu"
        elif seconds < 86400:
            hours = int(seconds / 3600)
            return f"{hours} jam lalu"
        else:
            days = int(seconds / 86400)
            return f"{days} hari lalu"