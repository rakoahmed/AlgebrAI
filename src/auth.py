"""
Simple username-only authentication
"""
from functools import wraps
from flask import session, redirect, url_for, request

def login_required(f):
    """Decorator to require login for protected routes"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'student_id' not in session:
            return redirect(url_for('main.login', next=request.url))
        return f(*args, **kwargs)
    return decorated_function

def get_current_student_id():
    """Get current student ID from session"""
    return session.get('student_id')

def login_student(student_id):
    """Log in student by storing ID in session"""
    session['student_id'] = student_id

def logout_student():
    """Log out student by clearing session"""
    session.pop('student_id', None)