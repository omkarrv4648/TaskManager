from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db, socketio
from models import Task, User
from utils.validators import validate_task_data
from utils.helpers import parse_due_date
from sqlalchemy import or_

tasks_bp = Blueprint("tasks", __name__)

@tasks_bp.route("", methods=["GET"])
@jwt_required()
def get_tasks():
    user_id = int(get_jwt_identity())
    status = request.args.get("status", "")
    search = request.args.get("search", "").strip()
    priority = request.args.get("priority", "")
    sort_by = request.args.get("sort_by", "created_at")
    order = request.args.get("order", "desc")

    query = Task.query.filter_by(user_id=user_id)

    if status and status in ["Todo", "In Progress", "Completed"]:
        query = query.filter_by(status=status)

    if priority and priority in ["Low", "Medium", "High"]:
        query = query.filter_by(priority=priority)

    if search:
        query = query.filter(
            or_(
                Task.title.ilike(f"%{search}%"),
                Task.description.ilike(f"%{search}%")
            )
        )

    if sort_by in ["created_at", "due_date", "priority", "status", "title"]:
        col = getattr(Task, sort_by, Task.created_at)
        if order == "asc":
            query = query.order_by(col.asc())
        else:
            query = query.order_by(col.desc())
    else:
        query = query.order_by(Task.created_at.desc())

    tasks = query.all()
    return jsonify({"success": True, "tasks": [t.to_dict() for t in tasks], "count": len(tasks)}), 200

@tasks_bp.route("/stats", methods=["GET"])
@jwt_required()
def get_stats():
    user_id = int(get_jwt_identity())
    total = Task.query.filter_by(user_id=user_id).count()
    todo = Task.query.filter_by(user_id=user_id, status="Todo").count()
    in_progress = Task.query.filter_by(user_id=user_id, status="In Progress").count()
    completed = Task.query.filter_by(user_id=user_id, status="Completed").count()
    high_priority = Task.query.filter_by(user_id=user_id, priority="High").count()

    return jsonify({
        "success": True,
        "stats": {
            "total": total,
            "todo": todo,
            "in_progress": in_progress,
            "completed": completed,
            "high_priority": high_priority
        }
    }), 200

@tasks_bp.route("/<int:task_id>", methods=["GET"])
@jwt_required()
def get_task(task_id):
    user_id = int(get_jwt_identity())
    task = Task.query.filter_by(id=task_id, user_id=user_id).first()
    if not task:
        return jsonify({"success": False, "message": "Task not found"}), 404
    return jsonify({"success": True, "task": task.to_dict()}), 200

@tasks_bp.route("", methods=["POST"])
@jwt_required()
def create_task():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    valid, errors = validate_task_data(data)
    if not valid:
        return jsonify({"success": False, "message": "Validation failed", "errors": errors}), 400

    task = Task(
        title=data["title"].strip(),
        description=data.get("description", "").strip() or None,
        status=data.get("status", "Todo"),
        priority=data.get("priority", "Medium"),
        due_date=parse_due_date(data.get("due_date")),
        user_id=user_id
    )
    db.session.add(task)
    db.session.commit()

    socketio.emit("task_update", {"action": "created", "task": task.to_dict()}, room=f"user_{user_id}")

    return jsonify({"success": True, "message": "Task created", "task": task.to_dict()}), 201

@tasks_bp.route("/<int:task_id>", methods=["PUT"])
@jwt_required()
def update_task(task_id):
    user_id = int(get_jwt_identity())
    task = Task.query.filter_by(id=task_id, user_id=user_id).first()
    if not task:
        return jsonify({"success": False, "message": "Task not found"}), 404

    data = request.get_json() or {}
    valid, errors = validate_task_data(data)
    if not valid:
        return jsonify({"success": False, "message": "Validation failed", "errors": errors}), 400

    task.title = data["title"].strip()
    task.description = data.get("description", "").strip() or None
    task.status = data.get("status", task.status)
    task.priority = data.get("priority", task.priority)
    task.due_date = parse_due_date(data.get("due_date"))
    db.session.commit()

    socketio.emit("task_update", {"action": "updated", "task": task.to_dict()}, room=f"user_{user_id}")

    return jsonify({"success": True, "message": "Task updated", "task": task.to_dict()}), 200

@tasks_bp.route("/<int:task_id>/complete", methods=["PATCH"])
@jwt_required()
def complete_task(task_id):
    user_id = int(get_jwt_identity())
    task = Task.query.filter_by(id=task_id, user_id=user_id).first()
    if not task:
        return jsonify({"success": False, "message": "Task not found"}), 404

    task.status = "Completed"
    db.session.commit()

    socketio.emit("task_update", {"action": "completed", "task": task.to_dict()}, room=f"user_{user_id}")

    return jsonify({"success": True, "message": "Task marked as completed", "task": task.to_dict()}), 200

@tasks_bp.route("/<int:task_id>", methods=["DELETE"])
@jwt_required()
def delete_task(task_id):
    user_id = int(get_jwt_identity())
    task = Task.query.filter_by(id=task_id, user_id=user_id).first()
    if not task:
        return jsonify({"success": False, "message": "Task not found"}), 404

    db.session.delete(task)
    db.session.commit()

    socketio.emit("task_update", {"action": "deleted", "task_id": task_id}, room=f"user_{user_id}")

    return jsonify({"success": True, "message": "Task deleted"}), 200
