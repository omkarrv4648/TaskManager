from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from models import User
from utils.validators import validate_email, validate_password

profile_bp = Blueprint("profile", __name__)

@profile_bp.route("", methods=["GET"])
@jwt_required()
def get_profile():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404
    return jsonify({"success": True, "profile": user.to_dict()}), 200

@profile_bp.route("", methods=["PUT"])
@jwt_required()
def update_profile():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404

    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()

    if email and email != user.email:
        valid, msg = validate_email(email)
        if not valid:
            return jsonify({"success": False, "message": msg}), 400
        if User.query.filter_by(email=email).first():
            return jsonify({"success": False, "message": "Email already in use"}), 409
        user.email = email

    current_password = data.get("current_password", "")
    new_password = data.get("new_password", "")

    if new_password:
        if not current_password or not user.check_password(current_password):
            return jsonify({"success": False, "message": "Current password is incorrect"}), 400
        valid, msg = validate_password(new_password)
        if not valid:
            return jsonify({"success": False, "message": msg}), 400
        user.set_password(new_password)

    db.session.commit()
    return jsonify({"success": True, "message": "Profile updated", "profile": user.to_dict()}), 200
