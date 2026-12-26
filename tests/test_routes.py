"""
Tests for Flask routes and endpoints
"""
import pytest
from src import create_app, routes
from src.models import Student, Item, Attempt, Mastery
from src.db import get_db_session, create_student

STUDENT = {'username': 'testuser', 'password': 'test-password'}

@pytest.fixture
def client(tmp_path, monkeypatch):
    """A test client on its own temporary database"""
    monkeypatch.setenv('DATABASE_URL', f'sqlite:///{tmp_path}/test.db')
    # Problem edits rewrite data/items.csv, so keep them away from the real file
    monkeypatch.setattr(routes, '_export_items_to_csv', lambda session: None)
    app = create_app()
    app.config['TESTING'] = True

    session = get_db_session()
    session.add_all([
        Item(id=1, prompt="Test 1", answer="1", concepts="basic", difficulty=0.3, hint1="Hint 1", hint2="Hint 2", solution="Solution 1"),
        Item(id=2, prompt="Test 2", answer="2", concepts="advanced", prereqs="basic", difficulty=0.7, hint1="Hint 1", hint2="Hint 2", solution="Solution 2"),
    ])
    session.commit()
    session.close()
    create_student(STUDENT['username'], STUDENT['password'], 'Test', 'User')
    return app.test_client()

def test_index_redirects_to_landing_page(client):
    """Test that index sends signed-out visitors to the landing page"""
    rv = client.get('/')
    assert rv.status_code == 302
    assert '/selection' in rv.location

def test_landing_page(client):
    """Test that the landing page is public"""
    rv = client.get('/selection')
    assert rv.status_code == 200
    assert b'Get x on its own' in rv.data

def test_login_get(client):
    """Test login page loads"""
    rv = client.get('/login')
    assert rv.status_code == 200
    assert b'Welcome to AlgebrAI' in rv.data

def test_login_post_success(client):
    """Test that a student with the right password gets in"""
    rv = client.post('/login', data=STUDENT)
    assert rv.status_code == 302
    assert client.get('/practice').status_code == 200

@pytest.mark.parametrize('data', [
    {'username': 'testuser', 'password': 'wrong'},
    {'username': 'nobody', 'password': 'test-password'},
])
def test_login_post_rejected(client, data):
    """Test that a wrong password or unknown username stays out"""
    assert client.post('/login', data=data).status_code == 200
    assert '/login' in client.get('/practice').location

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
    client.post('/login', data=STUDENT)
    
    # Access practice page
    rv = client.get('/practice')
    assert rv.status_code == 200
    assert b'Check answer' in rv.data

def test_submit_answer_correct(client):
    """Test submitting a correct answer"""
    # Login first
    client.post('/login', data=STUDENT)
    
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

def test_submit_in_place(client):
    """Test that the practice page can check an answer without reloading"""
    client.post('/login', data=STUDENT)
    rv = client.post('/submit', headers={'X-Requested-With': 'fetch'}, data={
        'item_id': 1, 'answer': '1', 'time_sec': 10.0, 'hints_used': 0
    })
    assert rv.status_code == 200
    assert rv.json['correct'] is True
    assert rv.json['mastery']['basic']['after'] > rv.json['mastery']['basic']['before']

def test_submit_answer_incorrect(client):
    """Test submitting an incorrect answer"""
    # Login first
    client.post('/login', data=STUDENT)
    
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
    client.post('/login', data=STUDENT)
    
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
    client.post('/login', data=STUDENT)
    
    # Request hint
    rv = client.post('/hint', data={
        'item_id': 1,
        'hints_used': 0
    })
    assert rv.status_code == 200
    
    # Should return JSON with hint
    data = rv.json
    assert 'hint' in data
    assert data['hint'] == 'Hint 1'  # First hint

def test_get_second_hint(client):
    """Test getting second hint"""
    # Login first
    client.post('/login', data=STUDENT)
    
    # Request second hint
    rv = client.post('/hint', data={
        'item_id': 1,
        'hints_used': 1
    })
    assert rv.status_code == 200
    
    data = rv.json
    assert data['hint'] == 'Hint 2'  # Second hint

def test_dashboard_requires_login(client):
    """Test that dashboard requires authentication"""
    rv = client.get('/dashboard')
    assert rv.status_code == 302
    assert '/login' in rv.location

def test_dashboard_with_login(client):
    """Test dashboard when logged in"""
    # Login first
    client.post('/login', data=STUDENT)
    
    rv = client.get('/dashboard')
    assert rv.status_code == 200
    assert b'Learning Dashboard' in rv.data

def test_logout(client):
    """Test logout functionality"""
    # Login first
    client.post('/login', data=STUDENT)
    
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
    """Test that admin page requires an admin login"""
    rv = client.get('/admin')
    assert rv.status_code == 302
    assert '/adminlogin' in rv.location

def test_mastery_updates_after_submission(client):
    """Test that mastery is updated after answer submission"""
    # Login first
    client.post('/login', data=STUDENT)
    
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
    client.post('/login', data=STUDENT)
    
    # Submit answer for invalid item
    rv = client.post('/submit', data={
        'item_id': 999,
        'answer': 'test',
        'time_sec': 10.0,
        'hints_used': 0
    })
    assert rv.status_code == 302
    
    with client.application.app_context():
        session = get_db_session()
        assert session.query(Attempt).count() == 0
        session.close()

if __name__ == '__main__':
    pytest.main([__file__])
