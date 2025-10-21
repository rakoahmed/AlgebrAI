"""
Database initialization and session management
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, scoped_session
from .models import Base, Student, Item, Mastery
from .csv_loader import load_items_from_csv
import os

engine = None
db_session = None

def init_db(app):
    """Initialize database and load seed data"""
    global engine, db_session
    
    db_url = app.config.get('DATABASE_URL', 'sqlite:///its.db')
    engine = create_engine(db_url, echo=False)
    
    # Create session factory
    session_factory = sessionmaker(bind=engine)
    db_session = scoped_session(session_factory)
    
    # Create all tables
    Base.metadata.create_all(engine)
    
    # Load seed data if database is empty
    with get_db_session() as session:
        if session.query(Item).count() == 0:
            csv_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'items.csv')
            if os.path.exists(csv_path):
                load_items_from_csv(csv_path, session)
                print(f"Loaded seed data from {csv_path}")

def get_db_session():
    """Get database session"""
    return db_session()

def close_db_session():
    """Close database session"""
    if db_session:
        db_session.remove()

def get_or_create_student(username):
    """Get existing student or create new one with initial mastery"""
    session = get_db_session()
    try:
        student = session.query(Student).filter_by(username=username).first()
        
        if not student:
            # Create new student
            student = Student(username=username)
            session.add(student)
            session.commit()
            
            # Initialize mastery for all concepts
            all_concepts = set()
            items = session.query(Item).all()
            for item in items:
                all_concepts.update(item.get_concepts_list())
            
            for concept in all_concepts:
                mastery = Mastery(student_id=student.id, concept=concept, p_mastery=0.30)
                session.add(mastery)
            
            session.commit()
        
        # Return a plain student id (primitive) so callers don't access ORM attributes
        # after the session is closed which can trigger lazy-loading errors.
        return student.id
    finally:
        session.close()

def get_student_mastery(student_id):
    """Get mastery dictionary for student"""
    session = get_db_session()
    try:
        masteries = session.query(Mastery).filter_by(student_id=student_id).all()
        return {m.concept: m.p_mastery for m in masteries}
    finally:
        session.close()

def update_student_mastery(student_id, concept, new_p_mastery):
    """Update mastery for a specific concept"""
    session = get_db_session()
    try:
        mastery = session.query(Mastery).filter_by(
            student_id=student_id, concept=concept
        ).first()
        
        if mastery:
            mastery.p_mastery = max(0.0, min(1.0, new_p_mastery))  # Clamp to [0,1]
        else:
            # Create new mastery entry
            mastery = Mastery(
                student_id=student_id, 
                concept=concept, 
                p_mastery=max(0.0, min(1.0, new_p_mastery))
            )
            session.add(mastery)
        
        session.commit()
    finally:
        session.close()