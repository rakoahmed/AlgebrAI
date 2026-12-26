"""
Flask application factory for AlgebrAI
"""
import os
import secrets
from flask import Flask
from dotenv import load_dotenv
from .db import init_db
from .routes import main_bp

def create_app():
    load_dotenv()
    
    # Get the project root directory (parent of 'src' package)
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    static_folder = os.path.join(project_root, 'static')
    
    app = Flask(__name__, static_folder=static_folder)
    secret_key = os.getenv('SECRET_KEY', '').strip()
    if not secret_key:
        # Never fall back to a fixed key: anyone who read it here could forge a login
        secret_key = secrets.token_hex(32)
        print("SECRET_KEY is not set. Using a random key, so logins end when the app restarts.")
    app.config['SECRET_KEY'] = secret_key
    app.config['DATABASE_URL'] = os.getenv('DATABASE_URL', 'sqlite:///src.db')
    app.config['ADMIN_USERNAME'] = os.getenv('ADMIN_USERNAME', '')
    app.config['ADMIN_PASSWORD'] = os.getenv('ADMIN_PASSWORD', '')
    
    # Initialize database
    init_db(app)
    
    # Register blueprints
    app.register_blueprint(main_bp)
    
    return app