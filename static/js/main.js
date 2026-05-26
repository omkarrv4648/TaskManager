// Main utilities
const API_BASE = '';

function getToken() {
    return localStorage.getItem('token');
}

function setToken(token) {
    localStorage.setItem('token', token);
}

function removeToken() {
    localStorage.removeItem('token');
}

function isLoggedIn() {
    return !!getToken();
}

function getAuthHeaders() {
    return {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + getToken()
    };
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toastId = 'toast-' + Date.now();
    const bgClass = type === 'success' ? 'bg-success' : type === 'error' ? 'bg-danger' : type === 'warning' ? 'bg-warning text-dark' : 'bg-info';
    const icon = type === 'success' ? 'bi-check-circle' : type === 'error' ? 'bi-x-circle' : type === 'warning' ? 'bi-exclamation-triangle' : 'bi-info-circle';

    const toastHtml = `
        <div id="${toastId}" class="toast align-items-center ${bgClass} text-white border-0" role="alert">
            <div class="d-flex">
                <div class="toast-body d-flex align-items-center gap-2">
                    <i class="bi ${icon}"></i>
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>
    `;
    container.insertAdjacentHTML('beforeend', toastHtml);
    const toastEl = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastEl, { delay: 4000 });
    toast.show();
    toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
}

function showSpinner() {
    document.getElementById('spinnerOverlay').classList.remove('d-none');
}

function hideSpinner() {
    document.getElementById('spinnerOverlay').classList.add('d-none');
}

function formatDate(dateStr) {
    if (!dateStr) return 'No due date';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function getPriorityBadge(priority) {
    const colors = { 'Low': 'bg-success', 'Medium': 'bg-warning text-dark', 'High': 'bg-danger' };
    return `<span class="badge ${colors[priority] || 'bg-secondary'} priority-badge">${priority}</span>`;
}

function getStatusBadge(status) {
    const colors = { 'Todo': 'bg-secondary', 'In Progress': 'bg-primary', 'Completed': 'bg-success' };
    const icons = { 'Todo': 'bi-circle', 'In Progress': 'bi-arrow-repeat', 'Completed': 'bi-check-circle' };
    return `<span class="badge ${colors[status] || 'bg-secondary'} status-badge"><i class="bi ${icons[status]} me-1"></i>${status}</span>`;
}

function getInitials(name) {
    return name ? name.substring(0, 2).toUpperCase() : 'U';
}

// Theme toggle
function initTheme() {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.body.classList.add('dark-mode');
    }
    const toggle = document.getElementById('themeToggle');
    if (toggle) {
        toggle.addEventListener('click', () => {
            document.body.classList.toggle('dark-mode');
            const isDark = document.body.classList.contains('dark-mode');
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
            toggle.innerHTML = isDark ? '<i class="bi bi-sun-fill"></i>' : '<i class="bi bi-moon-fill"></i>';
        });
        if (document.body.classList.contains('dark-mode')) {
            toggle.innerHTML = '<i class="bi bi-sun-fill"></i>';
        }
    }
}

// Logout
function logout() {
    removeToken();
    window.location.href = '/login';
}

function initLogout() {
    ['logoutBtn', 'mobileLogoutBtn', 'sidebarLogoutBtn'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', (e) => { e.preventDefault(); logout(); });
    });
}

// Auth guard for protected pages
function authGuard() {
    const publicPaths = ['/', '/login', '/register'];
    if (!isLoggedIn() && !publicPaths.includes(window.location.pathname)) {
        window.location.href = '/login';
        return false;
    }
    if (isLoggedIn() && (window.location.pathname === '/login' || window.location.pathname === '/register')) {
        window.location.href = '/dashboard';
        return false;
    }
    return true;
}

// Load user info
async function loadUserInfo() {
    if (!isLoggedIn()) return;
    try {
        const res = await fetch('/api/auth/me', { headers: getAuthHeaders() });
        const data = await res.json();
        if (data.success) {
            const user = data.user;
            const initials = getInitials(user.username);
            document.querySelectorAll('#userAvatar, #profileAvatar').forEach(el => {
                if (el) el.textContent = initials;
            });
            document.querySelectorAll('#userName').forEach(el => {
                if (el) el.textContent = user.username;
            });
            const welcome = document.getElementById('welcomeText');
            if (welcome) welcome.textContent = `Welcome back, ${user.username}!`;
            const pUser = document.getElementById('profileUsername');
            if (pUser) pUser.textContent = user.username;
            const pEmail = document.getElementById('profileEmail');
            if (pEmail) pEmail.textContent = user.email;
            const pJoined = document.getElementById('profileJoined');
            if (pJoined) pJoined.textContent = new Date(user.created_at).toLocaleDateString();
            const pTaskCount = document.getElementById('profileTaskCount');
            if (pTaskCount) pTaskCount.textContent = `${user.task_count} Tasks`;
            const pCompletedCount = document.getElementById('profileCompletedCount');
            if (pCompletedCount) pCompletedCount.textContent = `${user.completed_count} Done`;
            const pEmailInput = document.getElementById('profileEmailInput');
            if (pEmailInput) pEmailInput.value = user.email;
        }
    } catch (e) {
        console.error('Failed to load user info', e);
    }
}

// Password toggle
function initPasswordToggle() {
    document.querySelectorAll('#togglePassword').forEach(btn => {
        btn.addEventListener('click', function() {
            const input = this.closest('.input-group').querySelector('input');
            const icon = this.querySelector('i');
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.replace('bi-eye', 'bi-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.replace('bi-eye-slash', 'bi-eye');
            }
        });
    });
}

// Init
document.addEventListener('DOMContentLoaded', () => {
    authGuard();
    initTheme();
    initLogout();
    initPasswordToggle();
    if (isLoggedIn()) loadUserInfo();
});
