"""
Session-based authentication and access control
"""
from functools import wraps
from urllib.parse import urlsplit
from flask import abort, session, redirect, url_for, request
from .db import get_admin_flag

def is_safe_next(target):
    """True only for a path on this site, such as /practice?x=1"""
    if not target or not target.startswith('/') or target.startswith('//'):
        return False
    # Browsers read a backslash as a slash and drop control characters, so
    # "/\evil.com" and "/<tab>/evil.com" would both leave the site.
    if '\\' in target or any(ord(c) < 32 or ord(c) == 127 for c in target):
        return False
    return True

def redirect_after_login(default_endpoint):
    """Go to the requested page if it is on this site, else to the default"""
    target = request.args.get('next')
    if is_safe_next(target):
        return redirect(target)
    return redirect(url_for(default_endpoint))

def _redirect_to_login(endpoint):
    """Send a visitor to log in, and back here afterwards if this is a page"""
    if request.method != 'GET':
        # A redirect is always a GET, so a POST-only route can't be returned to
        return redirect(url_for(endpoint))
    parts = urlsplit(request.url)
    target = parts.path + (f'?{parts.query}' if parts.query else '')
    return redirect(url_for(endpoint, next=target))

def login_required(f):
    """Decorator to require login for protected routes"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'student_id' not in session:
            return _redirect_to_login('main.login')
        return f(*args, **kwargs)
    return decorated_function

def admin_required(f):
    """Decorator to require an admin account.

    Signed-out visitors go to the admin login; signed-in students get a 403.
    The flag is read from the database on every request, so removing it from
    an account takes effect at once.
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        student_id = get_current_student_id()
        flag = get_admin_flag(student_id) if student_id is not None else None
        if flag is None:  # signed out, or the account no longer exists
            return _redirect_to_login('main.adminlogin')
        if not flag:
            abort(403)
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