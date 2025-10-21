"""
Flask routes for the AlgebrAI
"""
import os
import csv
from datetime import datetime, timedelta
from flask import Blueprint, render_template, request, redirect, url_for, flash, session, jsonify
from .models import Student, Item, Attempt
from .db import get_db_session, get_or_create_student, get_student_mastery, update_student_mastery
from .auth import login_required, login_student, logout_student, get_current_student_id
from .policy import choose_next_item, check_advancement, get_mastery_summary
from .bkt import update_mastery_from_attempt
from .services import get_hint_for_item, rewrite_hint_friendly
from .csv_loader import load_items_from_csv

main_bp = Blueprint('main', __name__)

@main_bp.route('/')
def index():
    """Home page - redirect to practice or login"""
    if get_current_student_id():
        return redirect(url_for('main.practice'))
    return redirect(url_for('main.login'))

@main_bp.route('/login', methods=['GET', 'POST'])
def login():
    """Login page - simple username entry"""
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        if not username:
            flash('Please enter a username', 'error')
            return render_template('login.html')
        
        # Create or get student id (db helper now returns an int)
        student_id = get_or_create_student(username)
        login_student(student_id)
        
        next_page = request.args.get('next')
        if next_page:
            return redirect(next_page)
        return redirect(url_for('main.practice'))
    
    return render_template('login.html')

@main_bp.route('/logout')
def logout():
    """Logout and redirect to login"""
    logout_student()
    flash('You have been logged out', 'info')
    return redirect(url_for('main.login'))

@main_bp.route('/practice')
@login_required
def practice():
    """Main practice page - shows next problem"""
    student_id = get_current_student_id()
    session_obj = get_db_session()
    
    try:
        # Get student's current mastery
        mastery = get_student_mastery(student_id)
        
        # Get all items
        items = session_obj.query(Item).all()
        if not items:
            flash('No practice items available. Please contact administrator.', 'error')
            return redirect(url_for('main.dashboard'))
        
        # Use last_item_id from session to avoid repeats
        last_item_id = session.get("last_item_id")
        next_item = choose_next_item(items, mastery, last_item_id=last_item_id)
        
        # Store the chosen item so we don’t serve it again immediately
        if next_item:
            session["last_item_id"] = next_item.id
        
        # Check if ready to advance
        mastery_summary = get_mastery_summary(mastery)
        
        return render_template(
            'practice.html', 
            item=next_item, 
            mastery=mastery,
            mastery_summary=mastery_summary
        )
    finally:
        session_obj.close()


@main_bp.route('/submit', methods=['POST'])
@login_required
def submit_answer():
    """Handle answer submission"""
    student_id = get_current_student_id()
    session_obj = get_db_session()
    
    try:
        item_id = int(request.form.get('item_id'))
        user_answer = request.form.get('answer', '').strip()
        time_sec = float(request.form.get('time_sec', 0))
        hints_used = int(request.form.get('hints_used', 0))
        
        # Get the item
        item = session_obj.query(Item).filter_by(id=item_id).first()
        if not item:
            flash('Invalid problem', 'error')
            return redirect(url_for('main.practice'))
        
        # Check correctness
        correct_answer = item.answer.strip().lower()
        user_answer_clean = user_answer.lower()
        
        # Try numeric comparison if possible
        is_correct = False
        if user_answer_clean == correct_answer:
            is_correct = True
        else:
            # Try numeric comparison
            try:
                user_num = float(user_answer_clean)
                correct_num = float(correct_answer)
                is_correct = abs(user_num - correct_num) < 0.001
            except ValueError:
                is_correct = False
        
        # Record attempt
        attempt = Attempt(
            student_id=student_id,
            item_id=item_id,
            correct=is_correct,
            time_sec=time_sec,
            hints_used=hints_used
        )
        session_obj.add(attempt)
        
        # Update mastery using BKT
        concepts = item.get_concepts_list()
        current_mastery = get_student_mastery(student_id)
        
        for concept in concepts:
            current_p = current_mastery.get(concept, 0.30)
            from .bkt import bkt_update
            new_p = bkt_update(current_p, is_correct)
            update_student_mastery(student_id, concept, new_p)
        
        session_obj.commit()
        
        # Flash result
        if is_correct:
            flash('Correct! Well done.', 'success')
        else:
            flash(f'Not quite right. The correct answer is {item.answer}.', 'info')
        
        return redirect(url_for('main.practice'))
        
    except (ValueError, TypeError) as e:
        flash('Invalid submission', 'error')
        return redirect(url_for('main.practice'))
    finally:
        session_obj.close()

@main_bp.route('/hint', methods=['POST'])
@login_required
def get_hint():
    """Get hint for current problem"""
    student_id = get_current_student_id()
    session_obj = get_db_session()
    
    try:
        item_id = int(request.form.get('item_id'))
        hints_used = int(request.form.get('hints_used', 0))
        
        item = session_obj.query(Item).filter_by(id=item_id).first()
        if not item:
            return jsonify({'error': 'Invalid problem'}), 400
        
        # Get base hint
        hint_text = get_hint_for_item(item, hints_used)
        
        # Optionally enhance with LLM
        mastery = get_student_mastery(student_id)
        enhanced_hint = rewrite_hint_friendly(hint_text, item.prompt, mastery)
        
        return jsonify({'hint': enhanced_hint})
        
    except (ValueError, TypeError):
        return jsonify({'error': 'Invalid request'}), 400
    finally:
        session_obj.close()

@main_bp.route('/dashboard')
@login_required
def dashboard():
    """Student dashboard showing progress"""
    student_id = get_current_student_id()
    session_obj = get_db_session()
    
    try:
        # Get mastery data
        mastery = get_student_mastery(student_id)
        mastery_summary = get_mastery_summary(mastery)
        
        # Get recent attempts
        recent_attempts = session_obj.query(Attempt)\
            .filter_by(student_id=student_id)\
            .order_by(Attempt.ts.desc())\
            .limit(10)\
            .all()
        
        # Add item info to attempts
        attempts_with_items = []
        for attempt in recent_attempts:
            item = session_obj.query(Item).filter_by(id=attempt.item_id).first()
            attempts_with_items.append({
                'attempt': attempt,
                'item': item
            })
        
        return render_template('dashboard.html',
                             mastery=mastery,
                             mastery_summary=mastery_summary,
                             recent_attempts=attempts_with_items)
    finally:
        session_obj.close()

@main_bp.route('/admin')
def admin():
    """Admin page for managing items"""
    return render_template('admin.html')

@main_bp.route('/admin/upload', methods=['POST'])
def admin_upload():
    """Upload CSV file with new items"""
    if 'file' not in request.files:
        flash('No file selected', 'error')
        return redirect(url_for('main.admin'))
    
    file = request.files['file']
    if file.filename == '':
        flash('No file selected', 'error')
        return redirect(url_for('main.admin'))
    
    if not file.filename.endswith('.csv'):
        flash('File must be a CSV', 'error')
        return redirect(url_for('main.admin'))
    
    try:
        # Save uploaded file temporarily
        temp_path = '/tmp/uploaded_items.csv'
        file.save(temp_path)
        
        # Load into database
        session_obj = get_db_session()
        load_items_from_csv(temp_path, session_obj)
        session_obj.close()
        
        # Clean up
        os.remove(temp_path)
        
        flash('Items uploaded successfully', 'success')
    except Exception as e:
        flash(f'Error uploading items: {str(e)}', 'error')
    
    return redirect(url_for('main.admin'))

@main_bp.route('/admin/create-sample')
def admin_create_sample():
    """Create sample CSV file"""
    flash('Sample CSV creation removed. Use your existing data/items.csv file.', 'info')
    return redirect(url_for('main.admin'))