# File: backend_ai/app/schemas/dashboard.py
# Pydantic Schemas untuk Dashboard API Response

from pydantic import BaseModel
from typing import List


class RecentLoginSchema(BaseModel):
    """Schema untuk data login terakhir mahasiswa"""
    student_name: str
    email: str
    login_time: str


class DailyLoginSchema(BaseModel):
    """Schema untuk data login harian"""
    date: str
    count: int


class DashboardStatsResponse(BaseModel):
    """Schema response utama untuk dashboard stats"""
    total_courses: int
    total_students: int
    recent_logins: List[RecentLoginSchema]
    daily_logins: List[DailyLoginSchema]