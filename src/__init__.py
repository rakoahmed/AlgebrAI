"""
Flask application factory for AlgebrAI
"""
import os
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
    app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')
    app.config['DATABASE_URL'] = os.getenv('DATABASE_URL', 'sqlite:///src.db')
    
    # Initialize database
    init_db(app)
    
    # Register blueprints
    app.register_blueprint(main_bp)
    
    return app