"""
SQLAlchemy database models for the ITS
"""
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from datetime import datetime
from .constants import DEFAULT_INITIAL_MASTERY
Base = declarative_base()

class Student(Base):
    __tablename__ = 'students'
    
    id = Column(Integer, primary_key=True)
    username = Column(String(50), unique=True, nullable=False)
    password = Column(String(255), unique=False, nullable=False)  # werkzeug hash
    firstname = Column(String(50), unique=False, nullable=False)
    lastname = Column(String(50), unique=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_admin = Column(Boolean, nullable=False, default=False)
    
    # Relationships
    attempts = relationship("Attempt", back_populates="student")
    masteries = relationship("Mastery", back_populates="student")

class Item(Base):
    __tablename__ = 'items'
    
    id = Column(Integer, primary_key=True)
    prompt = Column(Text, nullable=False)
    answer = Column(String(100), nullable=False)
    concepts = Column(String(200))  # comma-separated
    prereqs = Column(String(200))   # comma-separated
    difficulty = Column(Float, default=0.5)
    hint1 = Column(Text)
    hint2 = Column(Text)
    solution = Column(Text)
    
    # Relationships
    attempts = relationship("Attempt", back_populates="item")
    
    def get_concepts_list(self):
        """Return list of concepts for this item"""
        if not self.concepts:
            return []
        return [c.strip() for c in self.concepts.split(',') if c.strip()]
    
    def get_prereqs_list(self):
        """Return list of prerequisites for this item"""
        if not self.prereqs:
            return []
        return [p.strip() for p in self.prereqs.split(',') if p.strip()]

class Attempt(Base):
    __tablename__ = 'attempts'
    
    id = Column(Integer, primary_key=True)
    student_id = Column(Integer, ForeignKey('students.id'), nullable=False)
    item_id = Column(Integer, ForeignKey('items.id'), nullable=False)
    correct = Column(Boolean, nullable=False)
    time_sec = Column(Float, default=0.0)
    hints_used = Column(Integer, default=0)
    ts = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    student = relationship("Student", back_populates="attempts")
    item = relationship("Item", back_populates="attempts")

class Mastery(Base):
    __tablename__ = 'mastery'
    
    id = Column(Integer, primary_key=True)
    student_id = Column(Integer, ForeignKey('students.id'), nullable=False)
    concept = Column(String(100), nullable=False)
    p_mastery = Column(Float, default=DEFAULT_INITIAL_MASTERY)  # Initial mastery probability
    
    # Relationships
    student = relationship("Student", back_populates="masteries")