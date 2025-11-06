#!/usr/bin/env python3
"""
Main Flask application entry point for Adaptive Math ITS
"""
import os
from flask import Flask
from src import create_app

if __name__ == '__main__':
    app = create_app()
    port = int(os.environ.get('PORT', 8080))
    debug = os.environ.get('FLASK_ENV') == 'development'
    app.run(host='0.0.0.0', port=port, debug=debug)