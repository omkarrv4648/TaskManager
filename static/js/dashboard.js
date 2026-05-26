let allTasks = [];
let currentTaskId = null;
let socket = null;

function initSocket() {
    if (!isLoggedIn()) return;
    socket = io();
    socket.on('connect', () => {
        const userId = getToken() ? 'user_' + JSON.parse(atob(getToken().split('.')[1])).sub : null;
        if (userId) socket.emit('join', { room: userId });
    });
    socket.on('task_update', (data) => {
        showToast(`Task ${data.action}`, 'info');
        loadTasks();
        loadStats();
    });
}

async function loadStats() {
    if (!isLoggedIn()) return;
    try {
        const res = await fetch('/api/tasks/stats', { headers: getAuthHeaders() });
        const data = await res.json();
        if (data.success) {
            const s = data.stats;
            animateNumber('statTotal', s.total);
            animateNumber('statTodo', s.todo);
            animateNumber('statInProgress', s.in_progress);
            animateNumber('statCompleted', s.completed);
        }
    } catch (e) { console.error('Stats error', e); }
}

function animateNumber(id, target) {
    const el = document.getElementById(id);
    if (!el) return;
    const start = parseInt(el.textContent) || 0;
    const duration = 600;
    const startTime = performance.now();
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(start + (target - start) * ease);
        if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
}

async function loadTasks() {
    if (!isLoggedIn()) return;
    const status = document.getElementById('statusFilter')?.value || '';
    const search = document.getElementById('searchInput')?.value || '';
    const priority = document.getElementById('priorityFilter')?.value || '';
    const sortBy = document.getElementById('sortBy')?.value || 'created_at';

    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (search) params.append('search', search);
    if (priority) params.append('priority', priority);
    params.append('sort_by', sortBy);
    params.append('order', sortBy === 'due_date' || sortBy === 'title' ? 'asc' : 'desc');

    try {
        showSpinner();
        const res = await fetch(`/api/tasks?${params}`, { headers: getAuthHeaders() });
        const data = await res.json();
        hideSpinner();
        if (data.success) {
            allTasks = data.tasks;
            renderTasks();
        }
    } catch (e) {
        hideSpinner();
        showToast('Failed to load tasks', 'error');
    }
}

function renderTasks() {
    const grid = document.getElementById('tasksGrid');
    const empty = document.getElementById('emptyState');
    if (!grid) return;

    if (allTasks.length === 0) {
        grid.innerHTML = '';
        empty?.classList.remove('d-none');
        return;
    }
    empty?.classList.add('d-none');

    grid.innerHTML = allTasks.map(task => `
        <div class="col-md-6 col-xl-4 fade-in">
            <div class="card task-card p-3 h-100" data-task-id="${task.id}">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <div class="d-flex gap-2">
                        ${getStatusBadge(task.status)}
                        ${getPriorityBadge(task.priority)}
                    </div>
                    <div class="dropdown">
                        <button class="btn btn-sm btn-link text-muted p-0" data-bs-toggle="dropdown"><i class="bi bi-three-dots-vertical"></i></button>
                        <ul class="dropdown-menu dropdown-menu-end">
                            <li><a class="dropdown-item" href="#" onclick="openEditModal(${task.id}); return false;"><i class="bi bi-pencil me-2"></i>Edit</a></li>
                            <li><a class="dropdown-item" href="#" onclick="markComplete(${task.id}); return false;"><i class="bi bi-check-circle me-2"></i>Mark Complete</a></li>
                            <li><hr class="dropdown-divider"></li>
                            <li><a class="dropdown-item text-danger" href="#" onclick="openDeleteModal(${task.id}); return false;"><i class="bi bi-trash me-2"></i>Delete</a></li>
                        </ul>
                    </div>
                </div>
                <h6 class="fw-bold mb-1 ${task.status === 'Completed' ? 'text-decoration-line-through text-muted' : ''}">${escapeHtml(task.title)}</h6>
                <p class="text-muted small mb-2 text-truncate">${escapeHtml(task.description || 'No description')}</p>
                <div class="mt-auto d-flex justify-content-between align-items-center">
                    <small class="text-muted"><i class="bi bi-calendar me-1"></i>${formatDate(task.due_date)}</small>
                    <small class="text-muted">${formatDate(task.created_at).split(',')[0]}</small>
                </div>
            </div>
        </div>
    `).join('');

    // Click card to view details
    document.querySelectorAll('.task-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (e.target.closest('.dropdown') || e.target.closest('.dropdown-menu')) return;
            const id = card.dataset.taskId;
            openDetailModal(parseInt(id));
        });
    });
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Create Task
function initCreateTask() {
    const saveBtn = document.getElementById('saveTaskBtn');
    if (!saveBtn) return;
    saveBtn.addEventListener('click', async () => {
        const form = document.getElementById('createTaskForm');
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }
        const spinner = document.getElementById('saveTaskSpinner');
        saveBtn.disabled = true;
        spinner.classList.remove('d-none');

        const payload = {
            title: document.getElementById('taskTitle').value.trim(),
            description: document.getElementById('taskDescription').value.trim(),
            status: document.getElementById('taskStatus').value,
            priority: document.getElementById('taskPriority').value,
            due_date: document.getElementById('taskDueDate').value || null
        };

        try {
            const res = await fetch('/api/tasks', {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.success) {
                showToast('Task created successfully!', 'success');
                bootstrap.Modal.getInstance(document.getElementById('createTaskModal')).hide();
                form.reset();
                form.classList.remove('was-validated');
                loadTasks();
                loadStats();
            } else {
                showToast(data.message || 'Failed to create task', 'error');
            }
        } catch (e) {
            showToast('Network error', 'error');
        } finally {
            saveBtn.disabled = false;
            spinner.classList.add('d-none');
        }
    });
}

// Edit Task
function openEditModal(taskId) {
    const task = allTasks.find(t => t.id === taskId);
    if (!task) return;
    currentTaskId = taskId;
    document.getElementById('editTaskId').value = taskId;
    document.getElementById('editTaskTitle').value = task.title;
    document.getElementById('editTaskDescription').value = task.description || '';
    document.getElementById('editTaskStatus').value = task.status;
    document.getElementById('editTaskPriority').value = task.priority;
    document.getElementById('editTaskDueDate').value = task.due_date ? task.due_date.slice(0, 16) : '';
    new bootstrap.Modal(document.getElementById('editTaskModal')).show();
}

function initEditTask() {
    const updateBtn = document.getElementById('updateTaskBtn');
    if (!updateBtn) return;
    updateBtn.addEventListener('click', async () => {
        const form = document.getElementById('editTaskForm');
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }
        const spinner = document.getElementById('updateTaskSpinner');
        updateBtn.disabled = true;
        spinner.classList.remove('d-none');

        const payload = {
            title: document.getElementById('editTaskTitle').value.trim(),
            description: document.getElementById('editTaskDescription').value.trim(),
            status: document.getElementById('editTaskStatus').value,
            priority: document.getElementById('editTaskPriority').value,
            due_date: document.getElementById('editTaskDueDate').value || null
        };

        try {
            const res = await fetch(`/api/tasks/${currentTaskId}`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.success) {
                showToast('Task updated!', 'success');
                bootstrap.Modal.getInstance(document.getElementById('editTaskModal')).hide();
                loadTasks();
                loadStats();
            } else {
                showToast(data.message || 'Update failed', 'error');
            }
        } catch (e) {
            showToast('Network error', 'error');
        } finally {
            updateBtn.disabled = false;
            spinner.classList.add('d-none');
        }
    });
}

// Mark Complete
async function markComplete(taskId) {
    try {
        const res = await fetch(`/api/tasks/${taskId}/complete`, {
            method: 'PATCH',
            headers: getAuthHeaders()
        });
        const data = await res.json();
        if (data.success) {
            showToast('Task completed!', 'success');
            loadTasks();
            loadStats();
        } else {
            showToast(data.message || 'Failed', 'error');
        }
    } catch (e) {
        showToast('Network error', 'error');
    }
}

// Delete Task
function openDeleteModal(taskId) {
    currentTaskId = taskId;
    document.getElementById('deleteTaskId').value = taskId;
    new bootstrap.Modal(document.getElementById('deleteTaskModal')).show();
}

function initDeleteTask() {
    const confirmBtn = document.getElementById('confirmDeleteBtn');
    if (!confirmBtn) return;
    confirmBtn.addEventListener('click', async () => {
        const spinner = document.getElementById('deleteTaskSpinner');
        confirmBtn.disabled = true;
        spinner.classList.remove('d-none');
        try {
            const res = await fetch(`/api/tasks/${currentTaskId}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            const data = await res.json();
            if (data.success) {
                showToast('Task deleted', 'success');
                bootstrap.Modal.getInstance(document.getElementById('deleteTaskModal')).hide();
                loadTasks();
                loadStats();
            } else {
                showToast(data.message || 'Delete failed', 'error');
            }
        } catch (e) {
            showToast('Network error', 'error');
        } finally {
            confirmBtn.disabled = false;
            spinner.classList.add('d-none');
        }
    });
}

// Task Detail Modal
function openDetailModal(taskId) {
    const task = allTasks.find(t => t.id === taskId);
    if (!task) return;
    const body = document.getElementById('taskDetailBody');
    body.innerHTML = `
        <div class="mb-3">
            <div class="d-flex gap-2 mb-2">
                ${getStatusBadge(task.status)}
                ${getPriorityBadge(task.priority)}
            </div>
            <h5 class="fw-bold">${escapeHtml(task.title)}</h5>
        </div>
        <div class="mb-3">
            <label class="text-muted small fw-medium">Description</label>
            <p class="mb-0">${escapeHtml(task.description || 'No description provided.')}</p>
        </div>
        <div class="row g-2 mb-3">
            <div class="col-6">
                <label class="text-muted small fw-medium">Due Date</label>
                <p class="mb-0"><i class="bi bi-calendar me-1"></i>${formatDate(task.due_date)}</p>
            </div>
            <div class="col-6">
                <label class="text-muted small fw-medium">Created</label>
                <p class="mb-0"><i class="bi bi-clock me-1"></i>${formatDate(task.created_at)}</p>
            </div>
        </div>
        <div class="mb-0">
            <label class="text-muted small fw-medium">Last Updated</label>
            <p class="mb-0"><i class="bi bi-arrow-clockwise me-1"></i>${formatDate(task.updated_at)}</p>
        </div>
    `;
    document.getElementById('detailEditBtn').onclick = () => {
        bootstrap.Modal.getInstance(document.getElementById('taskDetailModal')).hide();
        openEditModal(taskId);
    };
    new bootstrap.Modal(document.getElementById('taskDetailModal')).show();
}

// Filters
function initFilters() {
    ['searchInput', 'statusFilter', 'priorityFilter', 'sortBy'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', debounce(loadTasks, 300));
            el.addEventListener('change', loadTasks);
        }
    });
}

function debounce(fn, ms) {
    let timer;
    return () => {
        clearTimeout(timer);
        timer = setTimeout(fn, ms);
    };
}

// Profile
function initProfile() {
    const form = document.getElementById('profileForm');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }
        const btn = document.getElementById('saveProfileBtn');
        const spinner = document.getElementById('saveProfileSpinner');
        btn.disabled = true;
        spinner.classList.remove('d-none');

        const payload = {
            email: document.getElementById('profileEmailInput').value.trim(),
            current_password: document.getElementById('currentPassword').value,
            new_password: document.getElementById('newPassword').value
        };

        try {
            const res = await fetch('/api/profile', {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.success) {
                showToast('Profile updated!', 'success');
                document.getElementById('currentPassword').value = '';
                document.getElementById('newPassword').value = '';
                loadUserInfo();
            } else {
                showToast(data.message || 'Update failed', 'error');
            }
        } catch (e) {
            showToast('Network error', 'error');
        } finally {
            btn.disabled = false;
            spinner.classList.add('d-none');
        }
    });
}

// Reset validation on modal close
function initModalReset() {
    ['createTaskModal', 'editTaskModal'].forEach(id => {
        const modal = document.getElementById(id);
        if (modal) {
            modal.addEventListener('hidden.bs.modal', () => {
                const form = modal.querySelector('form');
                if (form) {
                    form.classList.remove('was-validated');
                    form.reset();
                }
            });
        }
    });
}

// Init
document.addEventListener('DOMContentLoaded', () => {
    if (!isLoggedIn()) return;
    loadStats();
    loadTasks();
    initSocket();
    initCreateTask();
    initEditTask();
    initDeleteTask();
    initFilters();
    initProfile();
    initModalReset();
});
