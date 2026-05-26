from datetime import datetime

def parse_due_date(date_str):
    if not date_str:
        return None
    try:
        return datetime.fromisoformat(date_str.replace("Z", "+00:00")).replace(tzinfo=None)
    except ValueError:
        return None

def format_datetime(dt):
    if not dt:
        return None
    return dt.strftime("%b %d, %Y %I:%M %p")

def get_priority_color(priority):
    colors = {
        "Low": "success",
        "Medium": "warning",
        "High": "danger"
    }
    return colors.get(priority, "secondary")

def get_status_color(status):
    colors = {
        "Todo": "secondary",
        "In Progress": "primary",
        "Completed": "success"
    }
    return colors.get(status, "secondary")
