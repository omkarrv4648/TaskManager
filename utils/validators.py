import re
from datetime import datetime

def validate_username(username):
    if not username or len(username) < 3 or len(username) > 80:
        return False, "Username must be between 3 and 80 characters"
    if not re.match(r"^[a-zA-Z0-9_]+$", username):
        return False, "Username can only contain letters, numbers, and underscores"
    return True, ""

def validate_email(email):
    if not email or len(email) > 120:
        return False, "Email is required and must be under 120 characters"
    pattern = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
    if not re.match(pattern, email):
        return False, "Invalid email format"
    return True, ""

def validate_password(password):
    if not password or len(password) < 6:
        return False, "Password must be at least 6 characters"
    if len(password) > 128:
        return False, "Password must be under 128 characters"
    return True, ""

def validate_task_data(data):
    errors = {}
    title = data.get("title", "").strip()
    if not title or len(title) < 1 or len(title) > 200:
        errors["title"] = "Title is required and must be between 1 and 200 characters"

    status = data.get("status", "Todo")
    if status not in ["Todo", "In Progress", "Completed"]:
        errors["status"] = "Status must be Todo, In Progress, or Completed"

    priority = data.get("priority", "Medium")
    if priority not in ["Low", "Medium", "High"]:
        errors["priority"] = "Priority must be Low, Medium, or High"

    due_date = data.get("due_date")
    if due_date:
        try:
            datetime.fromisoformat(due_date.replace("Z", "+00:00"))
        except ValueError:
            errors["due_date"] = "Invalid due date format"

    return len(errors) == 0, errors
