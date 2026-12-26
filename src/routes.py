"""
Flask routes for the AlgebrAI
"""
import os
import csv
from datetime import datetime, timedelta
from flask import Blueprint, render_template, request, redirect, url_for, flash, session, jsonify
from .models import Student, Item, Attempt
from .db import get_db_session, get_or_create_student, get_student_mastery, update_student_mastery, get_student_attempt_counts, student_exists, create_student, attempt_login, proper_login, is_admin, get_student_attempted_items
from .auth import login_required, admin_required, redirect_after_login, login_student, logout_student, get_current_student_id
from .policy import choose_next_item, check_advancement, get_mastery_summary, PREREQ_THRESH, ADVANCE_THRESH
from .bkt import update_mastery_from_attempt
from .constants import DEFAULT_INITIAL_MASTERY
from .services import get_hint_for_item, rewrite_hint_friendly, generate_multiple_choice_options
from .csv_loader import load_items_from_csv
from .feedback import feedback_generator
from .content import SKILLS, SKILL_BY_KEY, skill_name, order_mastery, difficulty_word
from . import bkt as bkt_model
number_of_questions_into_repeat=6
main_bp = Blueprint('main', __name__)

main_bp.add_app_template_filter(skill_name)
main_bp.add_app_template_filter(order_mastery)
main_bp.add_app_template_filter(difficulty_word)

@main_bp.app_context_processor
def inject_user():
    """Make current user info available in all templates"""
    student_id = get_current_student_id()
    if student_id:
        with get_db_session() as db:
            student = db.query(Student).filter_by(id=student_id).first()
            if student:
                return {'current_username': student.username, 'is_admin': student.is_admin}
    return {'current_username': None,  'is_admin': False}

@main_bp.route('/')
def index():
    """Home page - redirect to practice or login"""
    if get_current_student_id():
        return redirect(url_for('main.practice'))
    # For logged-out users, start at the selection page to choose role
    return redirect(url_for('main.selection'))

@main_bp.route('/signup')
def signup():
    return render_template('signup.html')

@main_bp.route('/register', methods=['GET', 'POST'])
def register():
    """"Register page. Requires all fields."""
    if request.method == 'POST':
        firstname = request.form.get('firstname', '').strip()
        if not firstname:
            flash('Please enter a first name', 'error')
            return render_template('signup.html')
        
        lastname = request.form.get('lastname', '').strip()
        if not lastname:
            flash('Please enter a last name', 'error')
            return render_template('signup.html')
        
        username = request.form.get('username', '').strip()
        if not username:
            flash('Please enter a username', 'error')
            return render_template('signup.html')
        if(student_exists(username)):
            flash('Username in use, please try another', 'error')
            return render_template('signup.html')
        
        password = request.form.get('password', '').strip()
        if not password:
            flash('Please enter a password', 'error')
            return render_template('signup.html')
        
        password2 = request.form.get('password2', '').strip()
        if not password2:
            flash('Please confirm your password', 'error')
            return render_template('signup.html')
        if password != password2:
            flash('Please properly confirm your password', 'error')
            return render_template('signup.html')
        
        # Create or get student id (db helper now returns an int)
        student_id = create_student(username, password, firstname, lastname)
        return redirect(url_for('main.login'))
    
    return render_template('signup.html')

@main_bp.route('/login', methods=['GET', 'POST'])
def login():
    """Login page - simple username entry"""
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        password = request.form.get('password', '').strip()
        if not username:
            flash('Please enter a username', 'error')
            return render_template('login.html')
        
        if not student_exists(username):
            flash('Username not in use. Please register', 'error')
            return render_template('login.html')
        
        if not attempt_login(username, password):
            flash('Password not valid. Please try again', 'error')
            return render_template('login.html')
        
        # Get student id from validated username
        student_id = proper_login(username)
        login_student(student_id)
        
        return redirect_after_login('main.practice')
    
    return render_template('login.html')

@main_bp.route('/selection')
def selection():
    """Public landing page"""
    with get_db_session() as db:
        items = sorted(db.query(Item).all(), key=lambda i: i.difficulty or 0)
        by_skill = {}
        for item in items:
            for concept in item.get_concepts_list():
                by_skill.setdefault(concept, []).append(item)

        # The landing page demos use real problems and the tutor's own settings
        def short(item):
            return item.prompt.replace('Compute ', '').replace('Solve: ', '')

        ladder = {c: {'count': len(found), 'first': short(found[0]), 'last': short(found[-1])}
                  for c, found in by_skill.items()}
        demo = {c: [{'q': short(i), 'a': i.answer, 'w': i.solution or '',
                     'options': generate_multiple_choice_options(i)} for i in found[:4]]
                for c, found in by_skill.items() if c in SKILL_BY_KEY}
        nudge = next(({'q': short(i), 'steps': [i.hint1, i.hint2, i.solution]}
                      for i in by_skill.get('linear_equations', []) if i.hint1 and i.hint2 and i.solution), None)
    bkt = {'guess': bkt_model.GUESS, 'slip': bkt_model.SLIP, 'learn': bkt_model.LEARN,
           'cap': bkt_model.MAX_CHANGE_PER_UPDATE, 'start': 0.30,
           'opens': PREREQ_THRESH, 'goal': ADVANCE_THRESH}
    return render_template('selection.html', skills=SKILLS, ladder=ladder, total_items=len(items),
                           demo=demo, nudge=nudge, bkt=bkt)

@main_bp.route('/adminlogin', methods=['GET', 'POST'])
def adminlogin():
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        password = request.form.get('password', '').strip()
        if not username:
            flash('Please enter a username', 'error')
            return render_template('adminlogin.html')
        
        if not student_exists(username):
            flash('No such admin exists.', 'error')
            return render_template('adminlogin.html')
        
        if not is_admin(username):
            flash('This user is not an admin.', 'error')
            return render_template('adminlogin.html')
        
        if not attempt_login(username, password):
            flash('Password not valid. Please try again', 'error')
            return render_template('adminlogin.html')
        
        # Get admin id from validated username
        student_id = proper_login(username)
        login_student(student_id)

        return redirect_after_login('main.admin')
    return render_template('adminlogin.html')

@main_bp.route('/logout')
def logout():
    """Logout and redirect to login"""
    logout_student()
    flash('You have been logged out', 'info')
    # After logout, return to role selection
    return redirect(url_for('main.selection'))

@main_bp.route('/practice')
@main_bp.route('/practice/<concepts>') 
@login_required
def practice(concepts=None):
    """Main practice page - shows next problem"""
    student_id = get_current_student_id()
    print(f"DEBUG Practice: Student ID: {student_id}")
    session_obj = get_db_session()
    
    try:
        # Get student's current mastery and attempt counts
        mastery = get_student_mastery(student_id)
        attempt_counts = get_student_attempt_counts(student_id)
        #print(mastery.items())
        # Get all items
        
        if concepts!=None:
            con = [con for con, prob in mastery.items()]
            if not concepts in con:
                flash('No practice items available. Please contact administrator.', 'error')
                return redirect(url_for('main.dashboard'))
            items = session_obj.query(Item).filter(Item.concepts==concepts).all()
        else:
            items = session_obj.query(Item).all()
        if not items:
            flash('No practice items available. Please contact administrator.', 'error')
            return redirect(url_for('main.dashboard'))
        
        # Use last_item_id from session to avoid repeats
        
        last_item_id = session.get("last_item_id")
        
        print(f"DEBUG Practice: last_item_id: {last_item_id}")
        next_item = choose_next_item(items, mastery, last_item_id=last_item_id, attempt_counts=attempt_counts, student_id=student_id)
        
        # Store the chosen item so we don’t serve it again immediately
        
        if next_item:
            if type(last_item_id)!=type([]) or len(last_item_id)<=0:
                session["last_item_id"] =[next_item.id]
            elif len(last_item_id)>number_of_questions_into_repeat:
                session["last_item_id"] = last_item_id[len(last_item_id)-number_of_questions_into_repeat:]+[next_item.id] 
            else:
                session["last_item_id"] = last_item_id+[next_item.id]
			
        
        # Check if ready to advance
        mastery_summary = get_mastery_summary(mastery)
        if concepts==None:
            concepts2=""
        else:
            concepts2='/'+concepts
        
        # Prepare multiple-choice options for the current item
        options = generate_multiple_choice_options(next_item) if next_item else []

        return render_template(
            'practice.html', 
            item=next_item,
            concepts=concepts2, 
            mastery=mastery,
            mastery_summary=mastery_summary,
            options=options
        )
    finally:
        session_obj.close()



@main_bp.route('/submit', methods=['POST'])
@main_bp.route('/submit/<con>', methods=['POST'])
@login_required
def submit_answer(con=None):
	
    """Handle answer submission"""
    if con==None:
        con2=""
    else:
        con2='/'+con
    student_id = get_current_student_id()
    print(f"DEBUG Submit: Student ID: {student_id}")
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
            if con2==None:
                return redirect(url_for('main.practice'))
            return redirect(url_for('main.practice')+str(con2))
        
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
        print(f"DEBUG Submit: Created attempt for student {student_id}, item {item_id}, correct: {is_correct}")
        
        # Flush to ensure the attempt gets an ID and is written to the database
        session_obj.flush()
        print(f"DEBUG Submit: Flushed attempt to database, attempt ID: {attempt.id}")
        
        # Update mastery using BKT
        concepts = item.get_concepts_list()
        current_mastery = get_student_mastery(student_id)
        
        # Track concept mastery changes for milestone detection
        mastery_changes = {}
        
        for concept in concepts:
            current_p = current_mastery.get(concept, DEFAULT_INITIAL_MASTERY)
            from .bkt import bkt_update
            new_p = bkt_update(current_p, is_correct)
            update_student_mastery(student_id, concept, new_p, session_obj)
            
            # Check for concept mastery milestone (crossed 80% threshold)
            if current_p < 0.8 and new_p >= 0.8:
                mastery_changes[concept] = new_p
        
        session_obj.commit()
        print(f"DEBUG Submit: Committed attempt to database")
        
        # Get updated mastery and attempt counts for smart feedback
        updated_mastery = get_student_mastery(student_id)
        updated_attempt_counts = get_student_attempt_counts(student_id)
        
        # Collect feedback. Shown in place for fetch requests, flashed otherwise.
        messages = []
        if is_correct:
            smart_message = feedback_generator.get_success_feedback(
                student_id, item_id, hints_used, time_sec, updated_mastery
            )
            messages.append((smart_message, 'success'))
            
            # Check for concept mastery milestones
            for concept, mastery_level in mastery_changes.items():
                milestone_msg = feedback_generator.get_milestone_feedback(
                    'concept_mastery', 
                    concept=skill_name(concept).lower(),
                    mastery=mastery_level
                )
                messages.append((milestone_msg, 'success'))
            
            # Check for overall advancement milestone using intelligent criteria
            if check_advancement(updated_mastery, updated_attempt_counts):
                milestone_msg = feedback_generator.get_milestone_feedback(
                    'ready_advance'
                )
                messages.append((milestone_msg, 'info'))
        else:
            # Use encouraging feedback for incorrect answers
            encouraging_feedback = feedback_generator.get_incorrect_answer_feedback(item.answer)
            messages.append((encouraging_feedback, 'error'))
            if hints_used > 0:
                encouragement = feedback_generator.get_encouragement_feedback('hint_used')
                messages.append((encouragement, 'info'))

        if request.headers.get('X-Requested-With') == 'fetch':
            return jsonify({
                'correct': is_correct,
                'answer': item.answer,
                'solution': item.solution or '',
                'messages': [text for text, _ in messages],
                'mastery': {c: {'before': current_mastery.get(c, DEFAULT_INITIAL_MASTERY),
                                'after': updated_mastery.get(c, 0.0)} for c in concepts}
            })

        for text, category in messages:
            flash(text, category)
        if con2==None:
            return redirect(url_for('main.practice'))
        return redirect(url_for('main.practice')+str(con2))
        
    except (ValueError, TypeError) as e:
        flash('Invalid submission', 'error')
        if con2==None:
            return redirect(url_for('main.practice'))
        return redirect(url_for('main.practice')+str(con2))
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
    """Same page as /analytics, kept for existing links"""
    return analytics()

@main_bp.route('/analytics')
@login_required
def analytics():
    student_id = get_current_student_id()
    session_obj = get_db_session()
    
    try:
        # Get mastery data
        mastery = get_student_mastery(student_id)
        print(f"DEBUG Analytics: Student ID: {student_id}")
        print(f"DEBUG Analytics: Mastery data: {mastery}")
        
        # Get all attempts for analytics
        all_attempts = session_obj.query(Attempt)\
            .filter_by(student_id=student_id)\
            .order_by(Attempt.ts.desc()).all()
        
        # Debug: Check total attempts in database for this student
        total_attempts_count = session_obj.query(Attempt).filter_by(student_id=student_id).count()
        all_attempts_in_db = session_obj.query(Attempt).filter_by(student_id=student_id).all()
        
        print(f"DEBUG Analytics: Found {len(all_attempts)} attempts")
        print(f"DEBUG Analytics: Total attempts in DB for student {student_id}: {total_attempts_count}")
        print(f"DEBUG Analytics: All attempts in DB: {[(a.id, a.item_id, a.correct, a.ts) for a in all_attempts_in_db]}")
        if all_attempts:
            print(f"DEBUG Analytics: Recent attempts: {[(a.item_id, a.correct, a.ts) for a in all_attempts[:3]]}")
        
        # Calculate analytics
        analytics = calculate_learning_analytics(all_attempts, mastery)
        print(f"DEBUG Analytics: Calculated analytics: {analytics}")
        
        return render_template('progress.html', 
                             mastery=mastery,
                             analytics=analytics,
                             recent_attempts=all_attempts)
    finally:
        session_obj.close()

def calculate_learning_analytics(attempts, mastery):
    """Calculate comprehensive learning analytics."""
    if not attempts:
        return {
            'overall_accuracy': 0,
            'total_correct': 0,
            'total_attempts': 0,
            'current_streak': 0,
            'best_streak': 0,
            'learning_pattern': 'Solve a few problems to see how you learn.',
            'trend': 'stable',
            'optimal_time': 'Solve a few more to see your pace.',
            'next_recommendation': 'Start with addition and subtraction. They open up the rest.',
            'focus_areas': [],
            'study_tips': ['Read the problem twice', 'Use a hint when you are stuck', 'Do a little often']
        }
    
    total_attempts = len(attempts)
    total_correct = sum(1 for a in attempts if a.correct)
    overall_accuracy = total_correct / total_attempts if total_attempts > 0 else 0
    
    # Calculate streaks
    current_streak = 0
    best_streak = 0
    temp_streak = 0
    
    for attempt in reversed(attempts):  # Start from oldest
        if attempt.correct:
            temp_streak += 1
            best_streak = max(best_streak, temp_streak)
        else:
            temp_streak = 0
    
    # Current streak (from most recent)
    for attempt in attempts:
        if attempt.correct:
            current_streak += 1
        else:
            break
    
    # Determine learning pattern
    if overall_accuracy >= 0.8:
        learning_pattern = "You get most problems right."
    elif overall_accuracy >= 0.6:
        learning_pattern = "You get more right than wrong, and it is building."
    elif current_streak >= 3:
        learning_pattern = "You are on a good run right now."
    else:
        learning_pattern = "This is still new, so expect some misses."
    
    # Determine trend
    if len(attempts) >= 10:
        recent_5 = attempts[:5]
        older_5 = attempts[5:10]
        recent_acc = sum(1 for a in recent_5 if a.correct) / len(recent_5)
        older_acc = sum(1 for a in older_5 if a.correct) / len(older_5)
        
        if recent_acc > older_acc + 0.1:
            trend = 'improving'
        elif recent_acc < older_acc - 0.1:
            trend = 'declining'
        else:
            trend = 'stable'
    else:
        trend = 'stable'
    
    # Calculate average response time
    timed = [a.time_sec for a in attempts if a.time_sec and a.time_sec > 0]
    avg_time = sum(timed) / len(timed) if timed else 0
    
    if avg_time < 20:
        optimal_time = "You work fast. Take a second look before you check an answer."
    elif avg_time < 60:
        optimal_time = "Your pace is steady."
    else:
        optimal_time = "You take your time, which is fine."
    
    # Focus areas (concepts with lowest mastery)
    focus_areas = []
    if mastery:
        sorted_mastery = sorted(mastery.items(), key=lambda x: x[1])
        focus_areas = [concept for concept, level in sorted_mastery[:3] if level < 0.7]
    
    # Next recommendation
    if overall_accuracy >= 0.8:
        next_recommendation = "Go for harder problems. You are ready for them."
    elif current_streak >= 3:
        next_recommendation = "Keep going with problems like the last few."
    elif overall_accuracy < 0.5:
        next_recommendation = "Stay with the basics for now, and use the hints."
    else:
        next_recommendation = "Mix easy and medium problems."
    
    # Study tips
    study_tips = []
    if overall_accuracy < 0.6:
        study_tips.append("Open the hints to see how a problem breaks down")
        study_tips.append("Look back at the ones you missed below")
    if avg_time > 90:
        study_tips.append("Do some quick sums in your head to get faster")
    if current_streak == 0:
        study_tips.append("Do one easy problem to get going again")
    
    if not study_tips:
        study_tips = ["Try typing answers instead of choosing them", "Do a lesson on your lowest skill"]
    
    return {
        'overall_accuracy': overall_accuracy,
        'total_correct': total_correct,
        'total_attempts': total_attempts,
        'current_streak': current_streak,
        'best_streak': best_streak,
        'learning_pattern': learning_pattern,
        'trend': trend,
        'optimal_time': optimal_time,
        'next_recommendation': next_recommendation,
        'focus_areas': focus_areas,
        'study_tips': study_tips
    }

@main_bp.route('/admin')
@admin_required
def admin():
    """Admin page for managing items"""
    return render_template('admin.html')

@main_bp.route('/admin/upload', methods=['POST'])
@admin_required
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
@admin_required
def admin_create_sample():
    """Create sample CSV file"""
    flash('Sample CSV creation removed. Use your existing data/items.csv file.', 'info')
    return redirect(url_for('main.admin'))

@main_bp.route('/concepts')
@login_required
def concepts():
    """Concepts overview page showing all concepts organized by mastery level"""
    student_id = get_current_student_id()
    session_obj = get_db_session()
    
    try:
        # Get mastery data
        mastery = get_student_mastery(student_id)
        mastery_summary = get_mastery_summary(mastery)
        
        return render_template('concepts.html',
                             skills=SKILLS,
                             mastery=mastery,
                             mastery_summary=mastery_summary)
    finally:
        session_obj.close()

@main_bp.route('/admin/problems')
@admin_required
def admin_problems():
    """View and manage all problems"""
    session_obj = get_db_session()
    try:
        items = session_obj.query(Item).order_by(Item.id).all()
        return render_template('admin_problems.html', items=items)
    finally:
        session_obj.close()

@main_bp.route('/admin/problem/add', methods=['GET', 'POST'])
@admin_required
def admin_add_problem():
    """Add a new problem"""
    if request.method == 'POST':
        session_obj = get_db_session()
        try:
            difficulty = float(request.form.get('difficulty', 0.5))
            
            item = Item(
                prompt=request.form.get('prompt').strip(),
                answer=request.form.get('answer').strip(),
                concepts=request.form.get('concepts', '').strip(),
                prereqs=request.form.get('prereqs', '').strip(),
                difficulty=difficulty,
                hint1=request.form.get('hint1', '').strip(),
                hint2=request.form.get('hint2', '').strip(),
                solution=request.form.get('solution', '').strip()
            )
            
            session_obj.add(item)
            session_obj.commit()
            
            # Update CSV file
            _export_items_to_csv(session_obj)
            
            flash('Problem added successfully', 'success')
            return redirect(url_for('main.admin_problems'))
        except Exception as e:
            flash(f'Error adding problem: {str(e)}', 'error')
            return redirect(url_for('main.admin_add_problem'))
        finally:
            session_obj.close()
    
    return render_template('admin_problem_form.html', item=None)

@main_bp.route('/admin/problem/<int:item_id>/edit', methods=['GET', 'POST'])
@admin_required
def admin_edit_problem(item_id):
    """Edit an existing problem"""
    session_obj = get_db_session()
    try:
        item = session_obj.query(Item).filter_by(id=item_id).first()
        if not item:
            flash('Problem not found', 'error')
            return redirect(url_for('main.admin_problems'))
        
        if request.method == 'POST':
            item.prompt = request.form.get('prompt').strip()
            item.answer = request.form.get('answer').strip()
            item.concepts = request.form.get('concepts', '').strip()
            item.prereqs = request.form.get('prereqs', '').strip()
            item.difficulty = float(request.form.get('difficulty', 0.5))
            item.hint1 = request.form.get('hint1', '').strip()
            item.hint2 = request.form.get('hint2', '').strip()
            item.solution = request.form.get('solution', '').strip()
            
            session_obj.commit()
            
            # Update CSV file
            _export_items_to_csv(session_obj)
            
            flash('Problem updated successfully', 'success')
            return redirect(url_for('main.admin_problems'))
        
        return render_template('admin_problem_form.html', item=item)
    finally:
        session_obj.close()

@main_bp.route('/admin/problem/<int:item_id>/delete', methods=['POST'])
@admin_required
def admin_delete_problem(item_id):
    """Delete a problem"""
    session_obj = get_db_session()
    try:
        item = session_obj.query(Item).filter_by(id=item_id).first()
        if item:
            session_obj.delete(item)
            session_obj.commit()
            
            # Update CSV file
            _export_items_to_csv(session_obj)
            
            flash('Problem deleted successfully', 'success')
        else:
            flash('Problem not found', 'error')
    except Exception as e:
        flash(f'Error deleting problem: {str(e)}', 'error')
    finally:
        session_obj.close()
    
    return redirect(url_for('main.admin_problems'))

@main_bp.route('/admin/students')
@admin_required
def admin_students():
    """View all registered students"""
    session_obj = get_db_session()
    try:
        students = session_obj.query(Student).order_by(Student.created_at.desc()).all()
        
        # Get mastery summary for each student
        students_data = []
        for student in students:
            mastery = get_student_mastery(student.id)
            attempt_count = session_obj.query(Attempt).filter_by(student_id=student.id).count()
            mastery_summary = get_mastery_summary(mastery)
            
            students_data.append({
                'student': student,
                'attempt_count': attempt_count,
                'mastery_summary': mastery_summary
            })
        
        return render_template('admin_students.html', students_data=students_data)
    finally:
        session_obj.close()

def _export_items_to_csv(session_obj):
    """Export all items to CSV file"""
    csv_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'items.csv')
    
    items = session_obj.query(Item).order_by(Item.id).all()
    
    with open(csv_path, 'w', newline='', encoding='utf-8') as csvfile:
        fieldnames = ['id', 'prompt', 'answer', 'concepts', 'prereqs', 'difficulty', 'hint1', 'hint2', 'solution']
        writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
        
        writer.writeheader()
        for item in items:
            writer.writerow({
                'id': item.id,
                'prompt': item.prompt,
                'answer': item.answer,
                'concepts': item.concepts or '',
                'prereqs': item.prereqs or '',
                'difficulty': item.difficulty,
                'hint1': item.hint1 or '',
                'hint2': item.hint2 or '',
                'solution': item.solution or ''
            })

@main_bp.route('/tutorials')
@login_required
def tutorials():
    """Landing page for tutorials"""
    student_id = get_current_student_id()
    mastery = get_student_mastery(student_id)
    return render_template('tutorials.html', mastery=mastery, skills=SKILLS)

@main_bp.route('/tutorials/addition')
@login_required
def tutorial_addition():
    """Addition tutorial page"""
    return render_template('lesson.html', skill=SKILL_BY_KEY['add'])

@main_bp.route('/tutorials/subtraction')
@login_required
def tutorial_subtraction():
    """Subtraction tutorial page"""
    return render_template('lesson.html', skill=SKILL_BY_KEY['subtract'])

@main_bp.route('/tutorials/multiplication')
@login_required
def tutorial_multiplication():
    """Multiplication tutorial page"""
    return render_template('lesson.html', skill=SKILL_BY_KEY['multiply'])

@main_bp.route('/tutorials/division')
@login_required
def tutorial_division():
    """Division tutorial page"""
    return render_template('lesson.html', skill=SKILL_BY_KEY['divide'])

@main_bp.route('/tutorials/equations')
@login_required
def tutorial_equations():
    """Equations tutorial page"""
    return render_template('lesson.html', skill=SKILL_BY_KEY['linear_equations'])
