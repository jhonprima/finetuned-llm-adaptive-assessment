from pydantic import BaseModel, Field
from typing import List, Optional

# --- 1. Pastikan Bagian Ini ADA ---
class AdaptiveLevelContent(BaseModel):
    title: str
    summary: str
    content: str

class AdaptiveContent(BaseModel):
    easy: Optional[AdaptiveLevelContent] = None
    medium: Optional[AdaptiveLevelContent] = None
    hard: Optional[AdaptiveLevelContent] = None
# ----------------------------------

class Test(BaseModel):
    test_id: str
    title: str
    type: str
    total_questions: int

class Lesson(BaseModel):
    lesson_id: str
    title: str
    order: int
    content_summary: str
    duration_minutes: int
    tests: List[Test] = []
    
    # --- 2. Pastikan Field Ini ADA ---
    adaptive_content: Optional[AdaptiveContent] = None 

class CourseDetail(BaseModel):
    course_id: str
    title: str
    description: str
    instructor_id: str
    lessons: List[Lesson]

    class Config:
        from_attributes = True