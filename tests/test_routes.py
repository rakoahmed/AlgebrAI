"""
Tests for Flask routes and endpoints
"""
import pytest
import tempfile
import os
from src import create_app
from src.models import Student, Item, Attempt, Mastery
from src.db import get_db_session

@pytest.fixture
def app():
    """Create test app with temporary database"""
    db_fd, db_path = tempfile.mkstemp()
    
    app = create_app()
    app.config['TESTING'] = True
    app.config['DATABASE_URL'] = f'sqlite:///{db_path}'
    app.config['WTF_CSRF_ENABLED'] = False  # Disable CSRF for testing
    
    with app.app_context():
        # Create test data
        session = get_db_session()
        
        # Create test items
        test_items = [
            Item(id=1, prompt="Test 1", answer="1", concepts="basic", difficulty=0.3, hint1="Hint 1", hint2="Hint 2", solution="Solution 1"),
            Item(id=2, prompt="Test 2", answer="2", concepts="advanced", prereqs="basic", difficulty=0.7, hint1="Hint 1", hint2="Hint 2", solution="Solution 2")
        ]
        
        for item in test_items:
            session.add(item)
        session.commit()
        session.close()
    
    yield app
    
    # Cleanup
    os.close(db_fd)
    os.unlink(db_path)

@pytest.fixture
def client(app):
    """Create test client"""
    return app.test_client()

@pytest.fixture
def runner(app):
    """Create test CLI runner"""
    return app.test_cli_runner()

def test_index_redirect_to_login(client):
    """Test that index redirects to login when not authenticated"""
    rv = client.get('/')
    assert rv.status_code == 302
    assert '/login' in rv.location

def test_login_get(client):
    """Test login page loads"""
    rv = client.get('/login')
    assert rv.status_code == 200
    assert b'Welcome to AlgebrAI' in rv.data

def test_login_post_success(client):
    """Test successful login creates/finds student"""
    rv = client.post('/login', data={'username': 'testuser'})
    assert rv.status_code == 302  # Redirect after successful login
    
    # Check that student was created
    with client.application.app_context():
        session = get_db_session()
        student = session.query(Student).filter_by(username='testuser').first()
        assert student is not None
        session.close()

def test_login_post_empty_username(client):
    """Test login with empty username"""
    rv = client.post('/login', data={'username': ''})
    assert rv.status_code == 200
    assert b'Please enter a username' in rv.data

def test_practice_requires_login(client):
    """Test that practice page requires authentication"""
    rv = client.get('/practice')
    assert rv.status_code == 302
    assert '/login' in rv.location

def test_practice_with_login(client):
    """Test practice page when logged in"""
    # Login first
    client.post('/login', data={'username': 'testuser'})
    
    # Access practice page
    rv = client.get('/practice')
    assert rv.status_code == 200
    assert b'Problem' in rv.data

def test_submit_answer_correct(client):
    """Test submitting a correct answer"""
    # Login first
    client.post('/login', data={'username': 'testuser'})
    
    # Submit correct answer
    rv = client.post('/submit', data={
        'item_id': 1,
        'answer': '1',
        'time_sec': 10.0,
        'hints_used': 0
    })
    assert rv.status_code == 302  # Redirect after submission
    
    # Check that attempt was recorded
    with client.application.app_context():
        session = get_db_session()
        student = session.query(Student).filter_by(username='testuser').first()
        attempt = session.query(Attempt).filter_by(student_id=student.id, item_id=1).first()
        assert attempt is not None
        assert attempt.correct == True
        session.close()

def test_submit_answer_incorrect(client):
    """Test submitting an incorrect answer"""
    # Login first
    client.post('/login', data={'username': 'testuser'})
    
    # Submit incorrect answer
    rv = client.post('/submit', data={
        'item_id': 1,
        'answer': 'wrong',
        'time_sec': 15.0,
        'hints_used': 1
    })
    assert rv.status_code == 302
    
    # Check that attempt was recorded as incorrect
    with client.application.app_context():
        session = get_db_session()
        student = session.query(Student).filter_by(username='testuser').first()
        attempt = session.query(Attempt).filter_by(student_id=student.id, item_id=1).first()
        assert attempt is not None
        assert attempt.correct == False
        assert attempt.hints_used == 1
        session.close()

def test_submit_numeric_answer(client):
    """Test numeric answer comparison"""
    # Login first
    client.post('/login', data={'username': 'testuser'})
    
    # Submit numeric answer with extra spaces
    rv = client.post('/submit', data={
        'item_id': 1,
        'answer': ' 1.0 ',
        'time_sec': 10.0,
        'hints_used': 0
    })
    assert rv.status_code == 302
    
    # Should be marked correct due to numeric comparison
    with client.application.app_context():
        session = get_db_session()
        student = session.query(Student).filter_by(username='testuser').first()
        attempt = session.query(Attempt).filter_by(student_id=student.id, item_id=1).first()
        assert attempt.correct == True
        session.close()

def test_get_hint(client):
    """Test hint endpoint"""
    # Login first
    client.post('/login', data={'username': 'testuser'})
    
    # Request hint
    rv = client.post('/hint', data={
        'item_id': 1,
        'hints_used': 0
    })
    assert rv.status_code == 200
    
    # Should return JSON with hint
    import json
    data = json.loads(rv.data)
    assert 'hint' in data
    assert data['hint'] == 'Hint 1'  # First hint

def test_get_second_hint(client):
    """Test getting second hint"""
    # Login first
    client.post('/login', data={'username': 'testuser'})
    
    # Request second hint
    rv = client.post('/hint', data={
        'item_id': 1,
        'hints_used': 1
    })
    assert rv.status_code == 200
    
    import json
    data = json.loads(rv.data)
    assert data['hint'] == 'Hint 2'  # Second hint

def test_dashboard_requires_login(client):
    """Test that dashboard requires authentication"""
    rv = client.get('/dashboard')
    assert rv.status_code == 302
    assert '/login' in rv.location

def test_dashboard_with_login(client):
    """Test dashboard when logged in"""
    # Login first
    client.post('/login', data={'username': 'testuser'})
    
    rv = client.get('/dashboard')
    assert rv.status_code == 200
    assert b'Learning Dashboard' in rv.data

def test_logout(client):
    """Test logout functionality"""
    # Login first
    client.post('/login', data={'username': 'testuser'})
    
    # Verify we can access protected page
    rv = client.get('/practice')
    assert rv.status_code == 200
    
    # Logout
    rv = client.get('/logout')
    assert rv.status_code == 302
    
    # Verify we can't access protected page anymore
    rv = client.get('/practice')
    assert rv.status_code == 302
    assert '/login' in rv.location

def test_admin_page(client):
    """Test admin page loads"""
    rv = client.get('/admin')
    assert rv.status_code == 200
    assert b'Admin Panel' in rv.data

def test_mastery_updates_after_submission(client):
    """Test that mastery is updated after answer submission"""
    # Login first
    client.post('/login', data={'username': 'testuser'})
    
    # Submit correct answer
    client.post('/submit', data={
        'item_id': 1,
        'answer': '1',
        'time_sec': 10.0,
        'hints_used': 0
    })
    
    # Check that mastery was updated
    with client.application.app_context():
        session = get_db_session()
        student = session.query(Student).filter_by(username='testuser').first()
        mastery = session.query(Mastery).filter_by(
            student_id=student.id, 
            concept='basic'
        ).first()
        assert mastery is not None
        assert mastery.p_mastery > 0.3  # Should be higher than initial
        session.close()

def test_invalid_item_submission(client):
    """Test submitting answer for non-existent item"""
    # Login first
    client.post('/login', data={'username': 'testuser'})
    
    # Submit answer for invalid item
    rv = client.post('/submit', data={
        'item_id': 999,
        'answer': 'test',
        'time_sec': 10.0,
        'hints_used': 0
    })
    assert rv.status_code == 302
    
    # Should redirect back to practice with error message
    rv = client.get('/practice', follow_redirects=True)
    # Note: Would need to check for flash message in a real test

if __name__ == '__main__':
    pytest.main([__file__])