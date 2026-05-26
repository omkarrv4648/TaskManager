from flask import Blueprint, render_template, send_from_directory
import os

main_bp = Blueprint("main", __name__)

@main_bp.route("/")
def index():
    return render_template("index.html")

@main_bp.route("/login")
def login_page():
    return render_template("login.html")

@main_bp.route("/register")
def register_page():
    return render_template("register.html")

@main_bp.route("/dashboard")
def dashboard_page():
    return render_template("dashboard.html")

@main_bp.route("/profile")
def profile_page():
    return render_template("profile.html")

@main_bp.route("/favicon.ico")
def favicon():
    return "", 204
