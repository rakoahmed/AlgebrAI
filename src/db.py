"""
Database initialization and session management
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, scoped_session
from .models import Base, Student, Item, Mastery, Attempt
from .csv_loader import load_items_from_csv
from werkzeug.security import check_password_hash, generate_password_hash
import hmac
import os

engine = None
session_factory = None

def init_db(app):
    """Initialize database and load seed data"""
    global engine, session_factory
    
    db_url = app.config.get('DATABASE_URL', 'sqlite:///src.db')
    # Add connection pooling and timeout settings for SQLite
    engine = create_engine(
        db_url, 
        echo=False,
        pool_timeout=20,
        pool_recycle=-1,
        connect_args={'timeout': 20}
    )
    
    # Create session factory
    session_factory = sessionmaker(bind=engine)
    
    # Create all tables
    Base.metadata.create_all(engine)
    
    # Load seed data if database is empty
    session = session_factory()
    try:
        if session.query(Item).count() == 0:
            csv_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'items.csv')
            if os.path.exists(csv_path):
                load_items_from_csv(csv_path, session)
                session.commit()
                print(f"Loaded seed data from {csv_path}")
        _ensure_admin(session, app.config.get('ADMIN_USERNAME'), app.config.get('ADMIN_PASSWORD'))
    finally:
        session.close()

def _ensure_admin(session, username, password):
    """Make the admin account match ADMIN_USERNAME and ADMIN_PASSWORD.

    Creates the account if it is missing and updates its password if the
    variable changed. With the variables unset, existing accounts are untouched.
    """
    # The login forms strip both fields, so strip here too
    username = (username or '').strip()
    password = (password or '').strip()
    if not username or not password:
        if username or password:
            print("Set both ADMIN_USERNAME and ADMIN_PASSWORD; ignoring the one that is set")
        if session.query(Student).filter_by(is_admin=True).count() == 0:
            print("No admin account yet. Set ADMIN_USERNAME and ADMIN_PASSWORD to create one.")
        return

    student = session.query(Student).filter_by(username=username).first()
    if student is None:
        create_admin(username, password, "Admin", "User")
    elif not student.is_admin:
        # Anyone can sign up with any name, so never promote an existing account
        print("ADMIN_USERNAME belongs to a student account. Choose another name.")
    elif not _is_hashed(student.password) or not check_password_hash(student.password, password):
        student.password = generate_password_hash(password)
        session.commit()

def _is_hashed(stored):
    """Tell a werkzeug hash from a plain-text password saved by older versions"""
    return stored.startswith(('scrypt:', 'pbkdf2:')) and stored.count('$') == 2

def get_db_session():
    """Get database session"""
    return session_factory()

def close_db_session():
    """Close database session - no longer needed with regular sessions"""
    pass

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

def student_exists(username):
    """Check if student with given username exists."""
    session = get_db_session()
    try:
        student = session.query(Student).filter_by(username=username).first()

        if not student:
            return False
        else:
            return True
    finally:
        session.close()

def attempt_login(username, password):
    """Test if password matches password stored with student in database."""
    session = get_db_session()

    try:
        student = session.query(Student).filter_by(username=username).first()

        if not student:
            return False
        if _is_hashed(student.password):
            return check_password_hash(student.password, password)

        # Row from before passwords were hashed: check it, then upgrade it
        if not hmac.compare_digest(student.password.encode(), password.encode()):
            return False
        student.password = generate_password_hash(password)
        session.commit()
        return True
    finally:
        session.close()

def proper_login(username):
    """Login to be done after password and username validated."""
    session = get_db_session()
    try:
        student = session.query(Student).filter_by(username=username).first()
        return student.id
    finally:
        session.close()

def create_student(username, password, firstname, lastname):
    """Creates a new student in database based on signup sheet."""
    session = get_db_session()
    # Create new student
    student = Student(username=username, password=generate_password_hash(password), firstname=firstname, lastname=lastname)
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

def create_admin(username, password, firstname, lastname):
    """Creates a new admin in database."""
    session = get_db_session()
    # Create new student
    student = Student(username=username, password=generate_password_hash(password), firstname=firstname, lastname=lastname, is_admin=True)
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

def is_admin(username):
    """"Checks if student is an admin. Returns false if not."""
    session = get_db_session()
    try:
        student = session.query(Student).filter_by(username=username).first()

        if not student.is_admin:
            return False
        else:
            return True
    finally:
        session.close()

def get_admin_flag(student_id):
    """True or False for an account's admin flag, None if there is no such account."""
    session = get_db_session()
    try:
        student = session.query(Student).filter_by(id=student_id).first()
        return None if student is None else bool(student.is_admin)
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

def update_student_mastery(student_id, concept, new_p_mastery, session=None):
    """Update mastery for a specific concept"""
    should_close_session = session is None
    if session is None:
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
        
        # Only commit if we created the session
        if should_close_session:
            session.commit()
    finally:
        # Only close if we created the session
        if should_close_session:
            session.close()

def get_student_attempt_counts(student_id):
    """Get attempt counts per concept for a student"""
    session = get_db_session()
    try:
        # Get all attempts for this student
        attempts = session.query(Attempt).filter_by(student_id=student_id).all()
        
        # Count attempts per concept
        concept_counts = {}
        for attempt in attempts:
            item = session.query(Item).filter_by(id=attempt.item_id).first()
            if item:
                concepts = item.get_concepts_list()
                for concept in concepts:
                    concept_counts[concept] = concept_counts.get(concept, 0) + 1
        
        return concept_counts
    finally:
        session.close()

def get_student_attempted_items(student_id):
    """Get set of item IDs that student has attempted"""
    session = get_db_session()
    try:
        attempts = session.query(Attempt).filter_by(student_id=student_id).all()
        return {attempt.item_id for attempt in attempts}
    finally:
        session.close()

def get_unseen_items_for_concept(student_id, concept):
    """Get items for a concept that the student hasn't attempted yet"""
    session = get_db_session()
    try:
        # Get all items for this concept
        all_items = session.query(Item).all()
        concept_items = [item for item in all_items if concept in item.get_concepts_list()]
        
        # Get attempted item IDs
        attempted_item_ids = get_student_attempted_items(student_id)
        
        # Return unseen items
        unseen_items = [item for item in concept_items if item.id not in attempted_item_ids]
        return unseen_items
    finally:
        session.close()

def get_least_attempted_items_for_concept(student_id, concept, limit=5):
    """Get items for a concept that have been attempted the least (for rotation)"""
    session = get_db_session()
    try:
        # Get all items for this concept
        all_items = session.query(Item).all()
        concept_items = [item for item in all_items if concept in item.get_concepts_list()]
        
        # Count attempts per item
        item_attempt_counts = {}
        attempts = session.query(Attempt).filter_by(student_id=student_id).all()
        
        for attempt in attempts:
            item_attempt_counts[attempt.item_id] = item_attempt_counts.get(attempt.item_id, 0) + 1
        
        # Sort items by attempt count (least attempted first)
        concept_items.sort(key=lambda item: item_attempt_counts.get(item.id, 0))
        
        return concept_items[:limit]
    finally:
        session.close()