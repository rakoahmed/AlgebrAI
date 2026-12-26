"""
Tests for who can reach the admin pages, how passwords are stored, and where
login may redirect. Every test gets its own temporary database.
"""
import io
import pytest
from flask import Flask
from src import create_app, routes
from src.db import get_db_session, create_student
from src.models import Item, Student

ADMIN = ('boss', 'boss-password')
STUDENT = ('sam', 'sam-password')

# Every admin route, with each method it accepts
ADMIN_ROUTES = [
    ('GET', '/admin'),
    ('POST', '/admin/upload'),
    ('GET', '/admin/create-sample'),
    ('GET', '/admin/problems'),
    ('GET', '/admin/problem/add'),
    ('POST', '/admin/problem/add'),
    ('GET', '/admin/problem/{id}/edit'),
    ('POST', '/admin/problem/{id}/edit'),
    ('POST', '/admin/problem/{id}/delete'),
    ('GET', '/admin/students'),
]

@pytest.fixture
def make_app(tmp_path, monkeypatch):
    """Build the app on a temporary database. Call again to restart it."""
    # Set, not unset: create_app loads .env, which fills in missing variables
    monkeypatch.setenv('DATABASE_URL', f'sqlite:///{tmp_path}/test.db')
    # Problem edits rewrite data/items.csv, so keep them away from the real file
    monkeypatch.setattr(routes, '_export_items_to_csv', lambda session: None)

    def build(username=ADMIN[0], password=ADMIN[1]):
        monkeypatch.setenv('ADMIN_USERNAME', username)
        monkeypatch.setenv('ADMIN_PASSWORD', password)
        app = create_app()
        app.config['TESTING'] = True
        return app
    return build

@pytest.fixture
def app(make_app):
    app = make_app()
    create_student(*STUDENT, 'Sam', 'Student')
    return app

@pytest.fixture
def client(app):
    return app.test_client()

def log_in(client, account, page='/login', **kwargs):
    return client.post(page, data={'username': account[0], 'password': account[1]}, **kwargs)

def query(fn):
    session = get_db_session()
    try:
        return fn(session)
    finally:
        session.close()

def stored_password(username):
    return query(lambda s: s.query(Student).filter_by(username=username).one().password)

def add_account(username, password, is_admin=False):
    """Insert a row as it is, the way older versions stored passwords"""
    def insert(session):
        session.add(Student(username=username, password=password, firstname='Old',
                            lastname='User', is_admin=is_admin))
        session.commit()
    query(insert)

def items():
    return query(lambda s: [(i.id, i.prompt) for i in s.query(Item).order_by(Item.id)])

def call(client, method, path):
    data = None
    if method == 'POST':
        data = {'prompt': 'Changed', 'answer': '1',
                'file': (io.BytesIO(b'not a csv'), 'items.txt')}
    return client.open(path.format(id=items()[0][0]), method=method, data=data)


# Admin routes

def test_route_list_is_complete(app):
    """A new /admin route has to be added to ADMIN_ROUTES"""
    actual = {(method, rule.rule.replace('<int:item_id>', '{id}'))
              for rule in app.url_map.iter_rules()
              if rule.rule == '/admin' or rule.rule.startswith('/admin/')
              for method in rule.methods - {'HEAD', 'OPTIONS'}}
    assert actual == set(ADMIN_ROUTES)

@pytest.mark.parametrize('method,path', ADMIN_ROUTES)
def test_signed_out_visitor_is_refused(client, method, path):
    before = items()
    rv = call(client, method, path)
    assert rv.status_code == 302
    assert rv.location.startswith('/adminlogin')
    assert items() == before

@pytest.mark.parametrize('method,path', ADMIN_ROUTES)
def test_student_is_refused(client, method, path):
    assert log_in(client, STUDENT).location == '/practice'
    before = items()
    assert call(client, method, path).status_code == 403
    assert items() == before

@pytest.mark.parametrize('method,path', ADMIN_ROUTES)
def test_admin_gets_in(client, method, path):
    assert log_in(client, ADMIN, '/adminlogin').location == '/admin'
    rv = call(client, method, path)
    if method == 'GET' and path != '/admin/create-sample':
        assert rv.status_code == 200
    else:
        assert rv.status_code == 302
        assert rv.location in ('/admin', '/admin/problems')

def test_admin_can_change_problems(client):
    log_in(client, ADMIN, '/adminlogin')
    first_id = items()[0][0]
    call(client, 'POST', '/admin/problem/{id}/edit')
    assert items()[0] == (first_id, 'Changed')
    call(client, 'POST', '/admin/problem/{id}/delete')
    assert first_id not in [i for i, _ in items()]

def test_student_cannot_use_admin_login(client):
    assert log_in(client, STUDENT, '/adminlogin').status_code == 200
    assert client.get('/admin').status_code == 302

def test_losing_admin_takes_effect_at_once(client):
    log_in(client, ADMIN, '/adminlogin')
    def demote(session):
        session.query(Student).filter_by(username=ADMIN[0]).one().is_admin = False
        session.commit()
    query(demote)
    assert client.get('/admin').status_code == 403

def test_session_of_deleted_account_is_refused(client):
    with client.session_transaction() as session:
        session['student_id'] = 9999
    assert client.get('/admin').status_code == 302


# The key that signs sessions

@pytest.mark.parametrize('value', ['', '  '])
def test_missing_secret_key_is_random(make_app, monkeypatch, value):
    monkeypatch.setenv('SECRET_KEY', value)
    first, second = make_app().config['SECRET_KEY'], make_app().config['SECRET_KEY']
    assert len(first) == len(second) == 64
    assert first != second

def test_secret_key_comes_from_environment(make_app, monkeypatch):
    monkeypatch.setenv('SECRET_KEY', 'from-the-environment')
    assert make_app().config['SECRET_KEY'] == 'from-the-environment'

def test_session_signed_with_old_public_key_is_refused(make_app, monkeypatch):
    monkeypatch.setenv('SECRET_KEY', '')
    app = make_app()
    admin_id = query(lambda s: s.query(Student).filter_by(is_admin=True).one().id)
    forger = Flask('forger')
    forger.secret_key = 'dev-secret-key-change-in-production'
    signer = forger.session_interface.get_signing_serializer(forger)
    client = app.test_client()
    client.set_cookie('session', signer.dumps({'student_id': admin_id}))
    assert client.get('/admin').status_code == 302


# Passwords

def test_signup_then_login(client):
    rv = client.post('/register', data={
        'firstname': 'New', 'lastname': 'Person', 'username': 'new',
        'password': 'new-password', 'password2': 'new-password'})
    assert rv.location == '/login'
    assert stored_password('new').startswith('scrypt:')
    assert log_in(client, ('new', 'wrong')).status_code == 200
    assert client.get('/practice').status_code == 302
    assert log_in(client, ('new', 'new-password')).location == '/practice'
    assert client.get('/practice').status_code == 200

@pytest.mark.parametrize('page,is_admin', [('/login', False), ('/adminlogin', True)])
def test_plaintext_row_is_hashed_on_login(client, page, is_admin):
    add_account('old', 'old-pässword', is_admin)
    assert log_in(client, ('old', 'wrong'), page).status_code == 200
    assert stored_password('old') == 'old-pässword'
    assert log_in(client, ('old', 'old-pässword'), page).status_code == 302
    hashed = stored_password('old')
    assert hashed.startswith('scrypt:')
    # Still works from the hash, and the hash itself is not a password
    assert log_in(client, ('old', 'old-pässword'), page).status_code == 302
    assert log_in(client, ('old', hashed), page).status_code == 200


# The admin account from the environment

def admins():
    return query(lambda s: [a.username for a in s.query(Student).filter_by(is_admin=True)])

@pytest.mark.parametrize('username,password', [('', ''), ('boss', ''), ('', 'boss-password')])
def test_no_admin_without_both_variables(make_app, username, password):
    make_app(username, password)
    assert admins() == []

def test_admin_is_hashed_and_survives_restart(make_app):
    make_app()
    first = stored_password(ADMIN[0])
    assert first.startswith('scrypt:')
    make_app()
    assert stored_password(ADMIN[0]) == first
    assert admins() == [ADMIN[0]]

def test_admin_is_created_when_students_already_exist(make_app):
    make_app('', '')
    create_student(*STUDENT, 'Sam', 'Student')
    client = make_app().test_client()
    assert log_in(client, ADMIN, '/adminlogin').location == '/admin'

def test_new_admin_password_replaces_old_one(make_app):
    make_app('', '')
    add_account('admin', 'leaked', is_admin=True)
    client = make_app('admin', 'replacement').test_client()
    assert log_in(client, ('admin', 'leaked'), '/adminlogin').status_code == 200
    assert log_in(client, ('admin', 'replacement'), '/adminlogin').location == '/admin'

def test_student_with_admin_username_is_not_promoted(make_app):
    make_app('', '')
    create_student(*STUDENT, 'Sam', 'Student')
    before = stored_password(STUDENT[0])
    make_app(STUDENT[0], 'other-password')
    assert admins() == []
    assert stored_password(STUDENT[0]) == before


# Where login may redirect

@pytest.mark.parametrize('page,account,default', [
    ('/login', STUDENT, '/practice'), ('/adminlogin', ADMIN, '/admin')])
@pytest.mark.parametrize('target', [
    'https://evil.example/', '//evil.example', '///evil.example', '/\\evil.example',
    '\\\\evil.example', '/\t/evil.example', '/\n/evil.example', ' //evil.example',
    'javascript:alert(1)', 'evil.example', ''])
def test_next_to_another_site_is_ignored(client, page, account, default, target):
    rv = log_in(client, account, page, query_string={'next': target})
    assert rv.status_code == 302
    assert rv.location == default

@pytest.mark.parametrize('login_page,account,page', [
    ('/login', STUDENT, '/concepts?a=1&b=2'), ('/adminlogin', ADMIN, '/admin/students')])
def test_login_returns_to_the_page_asked_for(client, login_page, account, page):
    sent_to = client.get(page).location
    assert sent_to.startswith(login_page + '?next=')
    assert log_in(client, account, sent_to).location == page

def test_login_after_refused_post_goes_to_default(client):
    assert client.post('/admin/upload').location == '/adminlogin'
    assert client.post('/submit').location == '/login'
