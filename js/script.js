// ========================================
// AI VOICE DETECTOR - MAIN JAVASCRIPT
// ========================================

// ========================================
// AUTHENTICATION SYSTEM (Frontend Only)
// ========================================

class AuthSystem {
    constructor() {
        this.users = this.loadUsers();
        this.currentUser = this.loadCurrentUser();
    }

    loadUsers() {
        const users = localStorage.getItem('voiceDetectorUsers');
        if (!users) {
            return [
                { id: 1, email: 'demo@voicedetector.com', password: 'Demo@123', name: 'Demo User', avatar: 'DU' },
            ];
        }

        try {
            return JSON.parse(users);
        } catch {
            localStorage.removeItem('voiceDetectorUsers');
            return [
                { id: 1, email: 'demo@voicedetector.com', password: 'Demo@123', name: 'Demo User', avatar: 'DU' },
            ];
        }
    }

    saveUsers() {
        localStorage.setItem('voiceDetectorUsers', JSON.stringify(this.users));
    }

    loadCurrentUser() {
        const user = localStorage.getItem('voiceDetectorCurrentUser');
        if (!user) {
            return null;
        }

        try {
            return JSON.parse(user);
        } catch {
            localStorage.removeItem('voiceDetectorCurrentUser');
            return null;
        }
    }

    saveCurrentUser(user) {
        localStorage.setItem('voiceDetectorCurrentUser', JSON.stringify(user));
        this.currentUser = user;
    }

    signup(name, email, password, confirmPassword) {
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedName = name.trim();
        if (password !== confirmPassword) {
            return { success: false, message: 'Passwords do not match' };
        }

        if (this.users.some(u => u.email === normalizedEmail)) {
            return { success: false, message: 'Email already registered' };
        }

        if (!this.validatePassword(password)) {
            return { success: false, message: 'Password must be at least 8 characters with uppercase, lowercase, and number' };
        }

        const newUser = {
            id: this.users.length + 1,
            email: normalizedEmail,
            password: password.trim(),
            name: normalizedName,
            avatar: name.split(' ').map(n => n[0]).join('').toUpperCase(),
            createdAt: new Date().toISOString(),
        };

        this.users.push(newUser);
        this.saveUsers();
        this.saveCurrentUser({ ...newUser, password: undefined });

        return { success: true, message: 'Account created successfully', user: newUser };
    }

    login(email, password) {
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedPassword = password.trim();
        const user = this.users.find(u => u.email === normalizedEmail && u.password === normalizedPassword);

        if (!user) {
            return { success: false, message: 'Invalid email or password' };
        }

        this.saveCurrentUser({ ...user, email: normalizedEmail, password: undefined });
        return { success: true, message: 'Login successful', user };
    }

    logout() {
        localStorage.removeItem('voiceDetectorCurrentUser');
        this.currentUser = null;
        window.location.href = 'login.html';
    }

    isAuthenticated() {
        return !!this.currentUser;
    }

    validatePassword(password) {
        const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
        return regex.test(password);
    }

    resetPassword(email, newPassword, confirmPassword) {
        if (newPassword !== confirmPassword) {
            return { success: false, message: 'Passwords do not match' };
        }

        const user = this.users.find(u => u.email === email);
        if (!user) {
            return { success: false, message: 'Email not found' };
        }

        user.password = newPassword;
        this.saveUsers();
        return { success: true, message: 'Password reset successful' };
    }
}

// Chat helpers
function appendChatMessage(who, htmlContent) {
    const container = document.getElementById('chatMessages');
    if (!container) return;
    const wrapper = document.createElement('div');
    wrapper.className = `chat-message ${who === 'user' ? 'user' : 'ai'}`;
    const badge = document.createElement('div');
    badge.className = who === 'user' ? 'message-badge user-badge' : 'message-badge';
    badge.textContent = who === 'user' ? 'You' : 'AI';
    const body = document.createElement('div');
    body.className = 'message-body';
    body.innerHTML = htmlContent;
    wrapper.appendChild(badge);
    wrapper.appendChild(body);
    container.appendChild(wrapper);
    container.scrollTop = container.scrollHeight;
}

async function sendChatPrompt() {
    const promptEl = document.getElementById('chatPrompt');
    if (!promptEl) return;
    const text = promptEl.value.trim();
    if (!text) return;
    appendChatMessage('user', `<p>${escapeHtml(text)}</p>`);
    promptEl.value = '';
    await performAssistantAction(text);
}

function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function performAssistantAction(prompt) {
    const p = prompt.toLowerCase();

    if (/last.*(record|recording|recorded|latest)/.test(p) || /latest/.test(p)) {
        const latest = detectionHistory.getAll()[0];
        if (!latest) {
            appendChatMessage('ai', '<p>I could not find any recordings yet. Please record or upload audio first.</p>');
            return;
        }
        const html = `
            <div style="display:flex;flex-direction:column;gap:10px;">
                <strong>${latest.fileName}</strong>
                <div>Result: <strong>${latest.result.toUpperCase()}</strong> — ${latest.percentage}%</div>
                <div>Confidence: ${latest.confidence}% — Threat: ${latest.threat}</div>
                <audio controls src="${latest.audioDataUrl}"></audio>
                <div style="color:var(--text-secondary); font-size:13px;">${latest.reason || ''}</div>
            </div>`;
        appendChatMessage('ai', html);
        return;
    }

    if (/play.*(last|latest|record)/.test(p) || /play audio/.test(p) || /listen/.test(p)) {
        const latest = detectionHistory.getAll()[0];
        if (!latest || !latest.audioDataUrl) {
            appendChatMessage('ai', '<p>No playable audio found. Please record or upload first.</p>');
            return;
        }
        try {
            const audio = new Audio(latest.audioDataUrl);
            audio.play().catch(() => {});
            appendChatMessage('ai', '<p>Playing the latest recording for you.</p>');
        } catch (e) {
            appendChatMessage('ai', '<p>Unable to play audio in this browser.</p>');
        }
        return;
    }

    if (/analy(z|s)e|explain/.test(p)) {
        // If there's selected audio, run analysis
        if (selectedAudioFile || recordedAudioBlob) {
            appendChatMessage('ai', '<p>Analyzing the current audio now — this may take a moment.</p>');
            await analyzeSelectedAudio();
            const latest = detectionHistory.getAll()[0];
            if (latest) {
                const html = `
                    <div style="display:flex;flex-direction:column;gap:10px;">
                        <strong>${latest.fileName}</strong>
                        <div>Result: <strong>${latest.result.toUpperCase()}</strong> — ${latest.percentage}%</div>
                        <div>Confidence: ${latest.confidence}% — Threat: ${latest.threat}</div>
                        <audio controls src="${latest.audioDataUrl}"></audio>
                        <div style="color:var(--text-secondary); font-size:13px;">${latest.reason || ''}</div>
                    </div>`;
                appendChatMessage('ai', html);
            }
        } else {
            appendChatMessage('ai', '<p>No audio selected. Please upload or record audio first.</p>');
        }
        return;
    }

    // Default assistant reply
    appendChatMessage('ai', `<p>I can help analyze recordings, play the latest audio, or show statistics. Try commands like "Play last recording", "Analyze current audio", or "Show last recorded data".</p>`);
}

const authSystem = new AuthSystem();

// ========================================
// UTILITY FUNCTIONS
// ========================================

function showToast(message, type = 'info') {
    const container = document.querySelector('.toast-container') || createToastContainer();
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas fa-${getToastIcon(type)}"></i>
        <span class="toast-message">${message}</span>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'toastSlideOut 0.3s ease-out forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function createToastContainer() {
    const container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
    return container;
}

function getToastIcon(type) {
    const icons = {
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle',
    };
    return icons[type] || 'info-circle';
}

function scrollToSection(id) {
    const element = document.getElementById(id);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
    }
}

function animateCounter(element, targetValue, duration = 2000) {
    const startValue = 0;
    const increment = targetValue / (duration / 16);
    let currentValue = startValue;

    const timer = setInterval(() => {
        currentValue += increment;
        if (currentValue >= targetValue) {
            element.textContent = Math.floor(targetValue).toLocaleString();
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(currentValue).toLocaleString();
        }
    }, 16);
}

function formatDate(date) {
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(date).toLocaleDateString('en-US', options);
}

function generateUID() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// ========================================
// THEME SYSTEM
// ========================================

class ThemeSystem {
    constructor() {
        this.theme = localStorage.getItem('voiceDetectorTheme') || 'dark';
        this.apply();
    }

    toggle() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        this.save();
        this.apply();
    }

    save() {
        localStorage.setItem('voiceDetectorTheme', this.theme);
    }

    apply() {
        document.documentElement.setAttribute('data-theme', this.theme);
    }

    isDark() {
        return this.theme === 'dark';
    }
}

const themeSystem = new ThemeSystem();

let selectedAudioFile = null;
let selectedAudioDataUrl = null;
let recordedAudioBlob = null;
let recordedChunks = [];
let mediaRecorder = null;
let audioContext = null;
let analyserNode = null;
let recordingStream = null;
let animationFrameId = null;
let isRecording = false;
let waveformCanvas = null;
let pitchCanvas = null;

// ========================================
// DETECTION HISTORY SYSTEM
// ========================================

class DetectionHistory {
    constructor() {
        this.detections = this.load();
    }

    load() {
        const data = localStorage.getItem('voiceDetectorHistory');
        if (!data) return [];

        try {
            return JSON.parse(data);
        } catch {
            localStorage.removeItem('voiceDetectorHistory');
            return [];
        }
    }

    save() {
        localStorage.setItem('voiceDetectorHistory', JSON.stringify(this.detections));
    }

    add(detection) {
        const newDetection = {
            id: generateUID(),
            fileName: detection.fileName,
            fileSize: detection.fileSize,
            result: detection.result, // 'fake' or 'real'
            percentage: detection.percentage,
            confidence: detection.confidence,
            date: new Date().toISOString(),
            duration: detection.duration || 0,
            threat: detection.threat || 'medium',
            engine: detection.engine || 'local',
            reason: detection.reason || '',
            features: detection.features || {},
            audioDataUrl: detection.audioDataUrl || null,
        };

        this.detections.unshift(newDetection);
        if (this.detections.length > 100) {
            this.detections.pop();
        }
        this.save();
        return newDetection;
    }

    getAll() {
        return this.detections;
    }

    delete(id) {
        this.detections = this.detections.filter(d => d.id !== id);
        this.save();
    }

    clear() {
        this.detections = [];
        this.save();
    }

    getStats() {
        const total = this.detections.length;
        const fake = this.detections.filter(d => d.result === 'fake').length;
        const real = this.detections.filter(d => d.result === 'real').length;
        const avgConfidence = total > 0 ? (this.detections.reduce((sum, d) => sum + d.confidence, 0) / total).toFixed(1) : 0;

        return { total, fake, real, avgConfidence };
    }
}

const detectionHistory = new DetectionHistory();

async function syncHistoryWithBackend() {
    try {
        const response = await fetch('/api/history');
        if (response.ok) {
            const data = await response.json();
            detectionHistory.detections = data.map(d => ({
                id: d.id,
                fileName: d.fileName,
                fileSize: 0,
                result: d.result,
                percentage: d.percentage,
                confidence: d.confidence,
                date: d.date,
                duration: d.duration,
                threat: d.threat
            }));
            detectionHistory.save();
            
            if (typeof updateDashboardStats === 'function') updateDashboardStats();
            if (typeof populateHistoryTable === 'function') populateHistoryTable();
            if (window.location.pathname.includes('statistics') && typeof window.updateChartsWithData === 'function') {
                window.updateChartsWithData();
            }
        }
    } catch (e) {
        console.warn('Backend unavailable for history sync', e);
    }
}

// ========================================
// DOM READY
// ========================================

document.addEventListener('DOMContentLoaded', function() {
    initNavigation();
    initSidebar();
    initNavbarActions();
    initAnimations();
    initForms();
    initModals();
    initDashboard();
    initDetectionUpload();
    checkAuthentication();
    if (typeof setupScrollAnimations !== 'undefined') setupScrollAnimations();
    initMobileMenu();
    initThemeToggle();
    syncHistoryWithBackend();
});

// ========================================
// NAVIGATION
// ========================================

function initNavigation() {
    // Mobile menu toggle
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');

    if (hamburger && navMenu) {
        hamburger.addEventListener('click', () => {
            navMenu.classList.toggle('active');
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.navbar-container')) {
                navMenu.classList.remove('active');
            }
        });
    }

    // Smooth scroll for nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            if (href.startsWith('#')) {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    });
}

// ========================================
// SIDEBAR
// ========================================

function initSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const dashboardContainer = document.querySelector('.dashboard-container');

    if (!sidebar || !dashboardContainer) return;

    // Create toggle button if needed
    const toggleBtn = document.querySelector('.sidebar-toggle');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            sidebar.classList.toggle('show');
        });
    }

    // Close sidebar on item click on mobile
    if (window.innerWidth < 1024) {
        document.querySelectorAll('.sidebar-item').forEach(item => {
            item.addEventListener('click', () => {
                sidebar.classList.remove('show');
            });
        });
    }

    // Set active sidebar item
    const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';
    document.querySelectorAll('.sidebar-item').forEach(item => {
        const href = item.getAttribute('href');
        if (href && href.includes(currentPage.replace('.html', ''))) {
            item.classList.add('active');
        }
    });
}

// ========================================
// ANIMATIONS
// ========================================

function initAnimations() {
    // Animated counters on scroll
    const observerOptions = {
        threshold: 0.5,
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting && entry.target.classList.contains('animated-number')) {
                const target = parseInt(entry.target.getAttribute('data-value'));
                if (!entry.target.animated) {
                    animateCounter(entry.target, target);
                    entry.target.animated = true;
                }
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    document.querySelectorAll('.animated-number').forEach(el => {
        observer.observe(el);
    });

    // Fade in animations on scroll
    const fadeInElements = document.querySelectorAll('[data-fade-in]');
    fadeInElements.forEach((el, index) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = `opacity 0.6s ease ${index * 0.1}s, transform 0.6s ease ${index * 0.1}s`;

        setTimeout(() => {
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
        }, 100);
    });
}

// ========================================
// FORM HANDLING
// ========================================

function initForms() {
    // Password toggle
    document.querySelectorAll('.password-toggle').forEach(toggleGroup => {
        const input = toggleGroup.querySelector('input');
        const toggleIcon = toggleGroup.querySelector('.toggle-icon');

        if (toggleIcon) {
            toggleIcon.addEventListener('click', () => {
                if (input.type === 'password') {
                    input.type = 'text';
                    toggleIcon.classList.remove('fa-eye-slash');
                    toggleIcon.classList.add('fa-eye');
                } else {
                    input.type = 'password';
                    toggleIcon.classList.remove('fa-eye');
                    toggleIcon.classList.add('fa-eye-slash');
                }
            });
        }
    });

    // Password strength meter
    document.querySelectorAll('input[type="password"][data-strength]').forEach(input => {
        input.addEventListener('input', function() {
            updatePasswordStrength(this);
        });
    });

    // Form validation
    document.querySelectorAll('form').forEach(form => {
        form.addEventListener('submit', function(e) {
            if (!validateForm(this)) {
                e.preventDefault();
            }
        });
    });

    // Real-time field validation
    document.querySelectorAll('input, textarea').forEach(field => {
        field.addEventListener('blur', function() {
            validateField(this);
        });
    });
}

function updatePasswordStrength(input) {
    const password = input.value;
    let strength = 0;

    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^a-zA-Z0-9]/.test(password)) strength++;

    const bars = input.parentElement.querySelectorAll('.strength-bar');
    const text = input.parentElement.querySelector('.strength-text');

    bars.forEach((bar, index) => {
        bar.classList.remove('weak', 'medium', 'strong');
        if (index < strength) {
            if (strength <= 2) {
                bar.classList.add('weak');
            } else if (strength <= 3) {
                bar.classList.add('medium');
            } else {
                bar.classList.add('strong');
            }
        }
    });

    if (text) {
        text.classList.remove('weak', 'medium', 'strong');
        if (strength <= 2) {
            text.textContent = 'Weak';
            text.classList.add('weak');
        } else if (strength <= 3) {
            text.textContent = 'Medium';
            text.classList.add('medium');
        } else {
            text.textContent = 'Strong';
            text.classList.add('strong');
        }
    }
}

function validateForm(form) {
    let isValid = true;

    form.querySelectorAll('input, textarea').forEach(field => {
        if (!validateField(field)) {
            isValid = false;
        }
    });

    return isValid;
}

function validateField(field) {
    let isValid = true;
    field.classList.remove('is-invalid');

    if (field.type === 'email' && field.value) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        isValid = emailRegex.test(field.value);
    }

    if (field.type === 'password' && field.value && field.hasAttribute('data-validate')) {
        isValid = field.value.length >= 8;
    }

    if (field.required && !field.value) {
        isValid = false;
    }

    if (!isValid) {
        field.classList.add('is-invalid');
    }

    return isValid;
}

// ========================================
// MODALS
// ========================================

function initModals() {
    // Modal close button
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', function() {
            this.closest('.modal').classList.remove('show');
        });
    });

    // Close modal on background click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('show');
            }
        });
    });
}

function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('show');
    }
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('show');
    }
}

// ========================================
// DASHBOARD
// ========================================

function initDashboard() {
    if (!document.querySelector('.dashboard-container')) return;

    // Update stats
    updateDashboardStats();

    // Profile menu actions are handled by top bar navigation events.

    // Setup logout button
    const logoutBtn = document.querySelector('[data-action="logout"]');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            authSystem.logout();
        });
    }

    // Chat prompt Enter key + actions
    const promptEl = document.getElementById('chatPrompt');
    const analyzeBtn = document.querySelector('[data-action="analyze"]');
    const recordBtn = document.querySelector('[data-action="record"]');

    if (promptEl) {
        promptEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendChatPrompt();
            }
        });
    }
    const sendBtn = document.getElementById('chatSend');
    if (sendBtn) sendBtn.addEventListener('click', sendChatPrompt);

    if (analyzeBtn) {
        // prefer analysis flow inside chat
        analyzeBtn.addEventListener('click', async () => {
            await analyzeSelectedAudio();
            const latest = detectionHistory.getAll()[0];
            if (latest) {
                const html = `<div><strong>${latest.fileName}</strong><p>${latest.result.toUpperCase()} (${latest.percentage}%)</p><audio controls src="${latest.audioDataUrl}"></audio><p style=\"color:var(--text-secondary);\">${latest.reason || ''}</p></div>`;
                appendChatMessage('ai', html);
            }
        });
    }

    if (recordBtn) {
        recordBtn.addEventListener('click', async () => {
            // start/stop handled by existing functions
            await startRecording();
            // show a quick user message
            appendChatMessage('user', '<p>Recorded audio created — you can analyze it now.</p>');
        });
    }
}

function updateDashboardStats() {
    const stats = detectionHistory.getStats();

    // Update stat cards
    const totalScansEl = document.querySelector('[data-stat="totalScans"]');
    const fakeVoicesEl = document.querySelector('[data-stat="fakeVoices"]');
    const realVoicesEl = document.querySelector('[data-stat="realVoices"]');
    const accuracyEl = document.querySelector('[data-stat="accuracy"]');

    if (totalScansEl) animateCounter(totalScansEl, stats.total);
    if (fakeVoicesEl) animateCounter(fakeVoicesEl, stats.fake);
    if (realVoicesEl) animateCounter(realVoicesEl, stats.real);
    if (accuracyEl) animateCounter(accuracyEl, parseInt(stats.avgConfidence) || 0);
}

// ========================================
// DETECTION UPLOAD
// ========================================

function initDetectionUpload() {
    const uploadArea = document.querySelector('.upload-area');
    const uploadInput = document.querySelector('input[type="file"]');
    const recordBtn = document.querySelector('[data-action="record"]');
    const analyzeBtn = document.querySelector('[data-action="analyze"]');
    const uploadStatus = document.getElementById('uploadStatus');
    waveformCanvas = document.getElementById('dashboardWaveform') || document.getElementById('waveformChart');
    pitchCanvas = document.getElementById('dashboardPitch');

    [waveformCanvas, pitchCanvas].forEach((canvas) => {
        if (!canvas) return;
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    });

    if (uploadArea && uploadInput) {
        uploadArea.addEventListener('click', () => uploadInput.click());

        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = 'var(--primary-color)';
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.style.borderColor = 'var(--border-color)';
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = 'var(--border-color)';
            handleSelectedAudioFile(e.dataTransfer.files[0]);
        });

        uploadInput.addEventListener('change', (e) => {
            handleSelectedAudioFile(e.target.files[0]);
        });
    }

    if (recordBtn) {
        recordBtn.addEventListener('click', startRecording);
    }

    if (analyzeBtn) {
        analyzeBtn.disabled = !selectedAudioFile && !recordedAudioBlob;
        analyzeBtn.addEventListener('click', analyzeSelectedAudio);
    }

    const uploadBtn = document.querySelector('[data-action="upload"]');
    const playBtn = document.getElementById('playAudioBtn');
    const audioPlayer = document.getElementById('dashboardAudioPlayer');

    const showStatsBtn = document.querySelector('[data-action="show-stats"]');
    const playLatestBtn = document.querySelector('[data-action="play-latest"]');

    if (uploadBtn && uploadInput) {
        uploadBtn.addEventListener('click', () => uploadInput.click());
    }

    if (playBtn) {
        playBtn.disabled = !selectedAudioFile && !recordedAudioBlob;
        playBtn.addEventListener('click', () => {
            const src = selectedAudioDataUrl || (selectedAudioFile ? URL.createObjectURL(selectedAudioFile) : null);
            if (!src) {
                showToast('No audio available to play.', 'warning');
                return;
            }
            if (audioPlayer) {
                audioPlayer.src = src;
                audioPlayer.style.display = 'block';
                audioPlayer.play().catch(() => {});
            }
        });
    }

    if (showStatsBtn) {
        showStatsBtn.addEventListener('click', () => {
            const latest = detectionHistory.getAll()[0];
            if (!latest) {
                showToast('No analysis data available yet.', 'info');
                return;
            }
            const analysisSummary = document.getElementById('analysisSummary');
            if (analysisSummary) {
                analysisSummary.innerHTML = `<strong>${latest.fileName}</strong> was flagged as <strong>${latest.result.toUpperCase()}</strong> with ${latest.confidence}% confidence. Reason: ${latest.reason || 'analysis details not available.'}`;
            }
        });
    }

    if (playLatestBtn) {
        playLatestBtn.addEventListener('click', () => {
            const latest = detectionHistory.getAll()[0];
            const src = latest?.audioDataUrl || selectedAudioDataUrl || (selectedAudioFile ? URL.createObjectURL(selectedAudioFile) : null);
            if (!src) {
                showToast('No latest recording available to play.', 'warning');
                return;
            }
            if (audioPlayer) {
                audioPlayer.src = src;
                audioPlayer.style.display = 'block';
                audioPlayer.play().catch(() => {});
            }
        });
    }

    if (uploadStatus && selectedAudioFile) {
        uploadStatus.textContent = `Selected: ${selectedAudioFile.name}`;
    }
}

function initNavbarActions() {
    const notifyBtn = document.querySelector('[data-action="notify"]');
    const profileBtn = document.querySelector('[data-action="profile"]');

    if (notifyBtn) {
        notifyBtn.addEventListener('click', () => {
            showToast('No new notifications at the moment.', 'info');
        });
    }

    if (profileBtn) {
        profileBtn.addEventListener('click', () => {
            window.location.href = 'profile.html';
        });
    }
}

async function detectAudioBackend(file) {
    const formData = new FormData();
    formData.append('audio_file', file);

    const response = await fetch('/api/detect', {
        method: 'POST',
        body: formData,
    });

    if (!response.ok) {
        throw new Error('Backend detection unavailable');
    }

    return response.json();
}

function arrayBufferToDataUrl(arrayBuffer, mimeType = 'audio/webm') {
    let binary = '';
    const bytes = new Uint8Array(arrayBuffer);
    const chunkSize = 0x8000;

    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }

    return `data:${mimeType};base64,${btoa(binary)}`;
}

function extractAudioFeatures(samples, sampleRate) {
    let sum = 0;
    let zeroCrossings = 0;
    let peak = 0;
    let magnitudeSum = 0;

    for (let i = 0; i < samples.length; i += 1) {
        const value = samples[i];
        sum += value * value;
        peak = Math.max(peak, Math.abs(value));
        magnitudeSum += Math.abs(value);
        if (i > 0 && samples[i - 1] * value < 0) {
            zeroCrossings += 1;
        }
    }

    const rms = Math.sqrt(sum / samples.length) || 0;
    const zcr = zeroCrossings / samples.length;
    const spectralCentroid = magnitudeSum > 0 ? samples.reduce((acc, value, idx) => acc + Math.abs(value) * idx, 0) / (magnitudeSum * sampleRate + 1e-9) : 0;

    return {
        rms: parseFloat(rms.toFixed(5)),
        zcr: parseFloat(zcr.toFixed(5)),
        peak: parseFloat(peak.toFixed(5)),
        energy: parseFloat(Math.min(1, rms * 5).toFixed(5)),
        spectralCentroid: parseFloat((spectralCentroid * 1000).toFixed(2)),
    };
}

function computeLocalScore(features) {
    let score = 0.5;
    score += Math.max(-0.3, Math.min(0.3, (features.zcr - 0.08) * 4));
    score += Math.max(-0.25, Math.min(0.25, (features.energy - 0.15) * 1.5));
    score += Math.max(-0.25, Math.min(0.25, (features.peak - 0.12) * 2));
    score += Math.max(-0.15, Math.min(0.15, (features.spectralCentroid / 1000 - 0.3)));
    return Math.max(0, Math.min(1, score));
}

function handleSelectedAudioFile(file) {
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
        showToast('Please upload a valid audio file.', 'error');
        return;
    }

    selectedAudioFile = file;
    recordedAudioBlob = null;
    selectedAudioDataUrl = null;

    const reader = new FileReader();
    reader.onload = async (event) => {
        const arrayBuffer = event.target.result;
        selectedAudioDataUrl = arrayBufferToDataUrl(arrayBuffer, file.type);
        updateUploadStatus(`Selected: ${file.name}`);

        const analyzeBtn = document.querySelector('[data-action="analyze"]');
        if (analyzeBtn) analyzeBtn.disabled = false;

        const playBtn = document.getElementById('playAudioBtn');
        if (playBtn) playBtn.disabled = false;

        const audioPlayer = document.getElementById('dashboardAudioPlayer');
        if (audioPlayer) {
            audioPlayer.src = selectedAudioDataUrl;
            audioPlayer.style.display = 'block';
        }

        showToast('Audio ready for analysis.', 'success');
        renderWaveformFromArrayBuffer(arrayBuffer);
    };
    reader.readAsArrayBuffer(file);
}

function renderWaveformFromArrayBuffer(arrayBuffer) {
    if (!waveformCanvas || !arrayBuffer) return;

    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    audioContext.decodeAudioData(arrayBuffer.slice(0), (audioBuffer) => {
        updateWaveformAndPitch(audioBuffer);
    }, (error) => {
        console.warn('Unable to render waveform from file.', error);
    });
}

function updateWaveformAndPitch(audioBuffer) {
    updateWaveformCanvas(audioBuffer);
    if (pitchCanvas) {
        updatePitchCanvas(audioBuffer);
    }
}

async function analyzeSelectedAudio() {
    const analyzeBtn = document.querySelector('[data-action="analyze"]');
    if (analyzeBtn) analyzeBtn.disabled = true;

    const file = selectedAudioFile || (recordedAudioBlob ? new File([recordedAudioBlob], 'recording.webm', { type: 'audio/webm' }) : null);
    if (!file) {
        showToast('Please record or upload audio first.', 'warning');
        if (analyzeBtn) analyzeBtn.disabled = false;
        return;
    }

    updateUploadStatus('Analyzing audio...');

    let backendResult = null;
    let reason = '';
    let engine = 'local-heuristic';
    let features = null;
    let score = null;

    try {
        backendResult = await detectAudioBackend(file);
    } catch (error) {
        console.warn('Backend unavailable, falling back to local detection.', error);
    }

    if (backendResult && backendResult.result) {
        engine = backendResult.engine || 'server';
        score = backendResult.percentage / 100;
        reason = `Detected using ${engine} inference.`;
    } else {
        const rawBuffer = await file.arrayBuffer();
        const decoded = await new Promise((resolve, reject) => {
            if (!audioContext) {
                audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }
            audioContext.decodeAudioData(rawBuffer.slice(0), resolve, reject);
        });

        features = extractAudioFeatures(decoded.getChannelData(0), decoded.sampleRate);
        score = computeLocalScore(features);
        reason = `Local analysis of audio features: zcr=${features.zcr}, energy=${features.energy}, peak=${features.peak}, centroid=${features.spectralCentroid}.`;
        if (features.zcr > 0.12) {
            reason += ' Higher zero-crossing rate suggests artificial modulation.';
        } else {
            reason += ' Lower zero-crossing rate is consistent with natural speech.';
        }
    }

    const fakePercentage = Math.round(score * 100);
    const realPercentage = 100 - fakePercentage;
    const confidence = Math.max(60, Math.min(100, Math.round(score * 100)));
    const resultType = fakePercentage > 50 ? 'fake' : 'real';
    const threat = resultType === 'fake' ? 'high' : 'low';

    detectionHistory.add({
        fileName: file.name,
        fileSize: (file.size / 1024).toFixed(2),
        result: resultType,
        percentage: fakePercentage,
        confidence,
        duration: Math.floor(Math.random() * 180) + 5,
        threat,
        engine,
        reason,
        features,
        audioDataUrl: selectedAudioDataUrl,
    });

    showDetectionResult(fakePercentage, realPercentage, confidence);
    updateDashboardStats();

    const confidenceEl = document.getElementById('confidenceValue');
    const resultEl = document.getElementById('resultValue');
    const actionEl = document.getElementById('actionValue');
    if (confidenceEl) confidenceEl.textContent = `${confidence}%`;
    if (resultEl) resultEl.textContent = resultType.toUpperCase();
    if (actionEl) actionEl.textContent = `Analyzed with ${engine}`;

    updateUploadStatus('Analysis complete.');
    if (analyzeBtn) analyzeBtn.disabled = false;
}

async function startRecording() {
    const recordBtn = document.querySelector('[data-action="record"]');
    if (!recordBtn) return;

    if (isRecording) {
        stopRecording();
        return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast('Microphone access is not supported in this browser.', 'error');
        return;
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recordingStream = stream;
        recordedAudioBlob = null;
        selectedAudioFile = null;
        selectedAudioDataUrl = null;
        recordedChunks = [];

        mediaRecorder = new MediaRecorder(stream);
        mediaRecorder.addEventListener('dataavailable', (event) => {
            if (event.data && event.data.size > 0) {
                recordedChunks.push(event.data);
            }
        });

        mediaRecorder.addEventListener('stop', () => {
            recordedAudioBlob = new Blob(recordedChunks, { type: 'audio/webm' });
            selectedAudioFile = new File([recordedAudioBlob], 'recording.webm', { type: 'audio/webm' });

            const reader = new FileReader();
            reader.onload = (event) => {
                const arrayBuffer = event.target.result;
                try {
                    selectedAudioDataUrl = arrayBufferToDataUrl(arrayBuffer, 'audio/webm');
                } catch (e) {
                    selectedAudioDataUrl = URL.createObjectURL(recordedAudioBlob);
                }

                updateUploadStatus('Recorded audio ready. Press Analyze to predict.');
                const analyzeBtn = document.querySelector('[data-action="analyze"]');
                if (analyzeBtn) analyzeBtn.disabled = false;
                const playBtn = document.getElementById('playAudioBtn');
                if (playBtn) playBtn.disabled = false;
                const audioPlayer = document.getElementById('dashboardAudioPlayer');
                if (audioPlayer) {
                    audioPlayer.src = selectedAudioDataUrl;
                    audioPlayer.style.display = 'block';
                }

                if (arrayBuffer instanceof ArrayBuffer) {
                    renderWaveformFromArrayBuffer(arrayBuffer);
                }
            };
            reader.readAsArrayBuffer(recordedAudioBlob);
        });

        mediaRecorder.start();
        isRecording = true;

        const recordLabel = recordBtn.querySelector('.record-label');
        recordBtn.classList.add('recording');
        if (recordLabel) recordLabel.textContent = 'Stop Recording';

        showToast('Recording started. Speak now.', 'success');
        initRecordingVisualizer(stream);
    } catch (error) {
        showToast('Unable to start microphone capture.', 'error');
        console.error(error);
    }
}

function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
    }

    if (recordingStream) {
        recordingStream.getTracks().forEach((track) => track.stop());
        recordingStream = null;
    }

    if (audioContext) {
        audioContext.suspend();
    }

    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }

    const recordBtn = document.querySelector('[data-action="record"]');
    if (recordBtn) {
        recordBtn.classList.remove('recording');
        const label = recordBtn.querySelector('.record-label');
        if (label) label.textContent = 'Record Voice';
    }

    isRecording = false;
}

function initRecordingVisualizer(stream) {
    if (!waveformCanvas) return;

    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    analyserNode = audioContext.createAnalyser();
    analyserNode.fftSize = 2048;
    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyserNode);
    drawRecordingWaveform();
}

function drawRecordingWaveform() {
    if (!waveformCanvas || !analyserNode) return;
    const ctx = waveformCanvas.getContext('2d');
    const bufferLength = analyserNode.fftSize;
    const dataArray = new Uint8Array(bufferLength);
    analyserNode.getByteTimeDomainData(dataArray);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, 0, waveformCanvas.width, waveformCanvas.height);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#00ff88';
    ctx.beginPath();

    const sliceWidth = waveformCanvas.width / bufferLength;
    let x = 0;

    for (let i = 0; i < bufferLength; i += 1) {
        const v = dataArray[i] / 128.0;
        const y = (v * waveformCanvas.height) / 2;

        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
        x += sliceWidth;
    }

    ctx.lineTo(waveformCanvas.width, waveformCanvas.height / 2);
    ctx.stroke();
    animationFrameId = requestAnimationFrame(drawRecordingWaveform);
}

function renderWaveformFromFile(file) {
    if (!waveformCanvas) return;
    const reader = new FileReader();

    reader.onload = async (event) => {
        try {
            if (!audioContext) {
                audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }
            const arrayBuffer = event.target.result;
            const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
            updateWaveformCanvas(audioBuffer);
        } catch (error) {
            console.warn('Unable to render waveform from file.', error);
        }
    };

    reader.readAsArrayBuffer(file);
}

function updateWaveformCanvas(audioBuffer) {
    if (!waveformCanvas) return;
    const ctx = waveformCanvas.getContext('2d');
    const channelData = audioBuffer.getChannelData(0);
    const width = waveformCanvas.width;
    const height = waveformCanvas.height;
    const step = Math.ceil(channelData.length / width);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, 0, width, height);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#55b5ff';
    ctx.beginPath();

    for (let i = 0; i < width; i += 1) {
        const sample = channelData[i * step] * 0.8;
        const y = (1 + sample) * height / 2;
        if (i === 0) {
            ctx.moveTo(i, y);
        } else {
            ctx.lineTo(i, y);
        }
    }

    ctx.stroke();
}

function updatePitchCanvas(audioBuffer) {
    if (!pitchCanvas) return;
    const ctx = pitchCanvas.getContext('2d');
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;
    const pitch = estimatePitch(channelData, sampleRate);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, 0, pitchCanvas.width, pitchCanvas.height);

    const freqText = pitch ? `${Math.round(pitch)} Hz` : 'No pitch detected';
    ctx.fillStyle = 'var(--text-primary)';
    ctx.font = '700 18px var(--font-primary)';
    ctx.fillText(freqText, 20, 32);

    const barWidth = Math.min(pitch || 0, 300) / 300 * (pitchCanvas.width - 40);
    ctx.fillStyle = 'rgba(124, 92, 255, 0.35)';
    ctx.fillRect(20, 60, pitchCanvas.width - 40, 24);
    ctx.fillStyle = 'rgba(124, 92, 255, 0.95)';
    ctx.fillRect(20, 60, barWidth, 24);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText('Pitch value', 20, 110);
}

function estimatePitch(data, sampleRate) {
    const size = 2048;
    const buffer = data.subarray(0, Math.min(data.length, size));
    let bestOffset = -1;
    let bestCorrelation = 0;
    const rms = Math.sqrt(buffer.reduce((sum, v) => sum + v * v, 0) / buffer.length);
    if (rms < 0.01) return 0;

    let lastCorrelation = 1;
    for (let offset = 20; offset < 1000; offset += 1) {
        let correlation = 0;
        for (let i = 0; i < buffer.length - offset; i += 1) {
            correlation += Math.abs(buffer[i] - buffer[i + offset]);
        }
        correlation = 1 - correlation / buffer.length;
        if (correlation > 0.9 && correlation > lastCorrelation) {
            bestCorrelation = correlation;
            bestOffset = offset;
        }
        lastCorrelation = correlation;
    }

    if (bestOffset === -1) return 0;
    return sampleRate / bestOffset;
}

function updateUploadStatus(message) {
    const uploadStatus = document.getElementById('uploadStatus');
    if (uploadStatus) {
        uploadStatus.textContent = message;
    }
}

function showDetectionResult(fakePercent, realPercent, confidence) {
    const resultBox = document.querySelector('.result-box');
    if (!resultBox) return;

    const isFake = fakePercent > 50;

    resultBox.style.display = 'block';
    resultBox.innerHTML = `
        <div class="result-badge ${isFake ? 'fake' : 'real'}">
            <i class="fas fa-${isFake ? 'exclamation-triangle' : 'check-circle'}"></i>
            ${isFake ? 'FAKE VOICE DETECTED' : 'REAL VOICE DETECTED'}
        </div>
        <div class="result-percentage">${fakePercent}%</div>
        <p class="result-description">
            This audio has a <strong>${fakePercent}%</strong> probability of being AI-generated.
            Confidence score: <strong>${confidence}%</strong>
        </p>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 20px;">
            <div style="text-align: center;">
                <p style="color: var(--text-secondary); font-size: 12px; margin-bottom: 8px;">Fake Voice</p>
                <p style="font-size: 28px; font-weight: 900; color: #ff006e; font-family: var(--font-display);">${fakePercent}%</p>
            </div>
            <div style="text-align: center;">
                <p style="color: var(--text-secondary); font-size: 12px; margin-bottom: 8px;">Real Voice</p>
                <p style="font-size: 28px; font-weight: 900; color: var(--success-color); font-family: var(--font-display);">${realPercent}%</p>
            </div>
        </div>
    `;
}

function showHistoryDetail(id) {
    const record = detectionHistory.getAll().find(item => item.id === id);
    if (!record) return;

    const modal = document.getElementById('historyDetailModal');
    if (!modal) return;

    modal.querySelector('.modal-title').textContent = `${record.fileName} · ${record.result.toUpperCase()}`;
    modal.querySelector('#historyResult').innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
            <div><strong>Result:</strong> ${record.result.toUpperCase()}</div>
            <div><strong>Confidence:</strong> ${record.confidence}%</div>
            <div><strong>Fake Score:</strong> ${record.percentage}%</div>
            <div><strong>Threat Level:</strong> ${record.threat}</div>
            <div><strong>Engine:</strong> ${record.engine}</div>
        </div>
        <p style="margin-top: 12px; color: var(--text-secondary);">${record.reason || 'No additional analysis details available.'}</p>
    `;

    const audioPlayer = modal.querySelector('#historyAudioPlayer');
    if (audioPlayer) {
        if (record.audioDataUrl) {
            audioPlayer.src = record.audioDataUrl;
            audioPlayer.style.display = 'block';
        } else {
            audioPlayer.style.display = 'none';
        }
    }

    const featuresEl = modal.querySelector('#historyFeatures');
    if (featuresEl) {
        if (record.features && Object.keys(record.features).length > 0) {
            featuresEl.innerHTML = Object.entries(record.features).map(([key, value]) => `
                <div><strong>${key}:</strong> ${value}</div>
            `).join('');
        } else {
            featuresEl.innerHTML = '<p style="color: var(--text-secondary);">Feature details are not available for this record.</p>';
        }
    }

    const waveformCanvas = modal.querySelector('#historyWaveform');
    if (waveformCanvas && record.audioDataUrl) {
        plotHistoryWaveform(record.audioDataUrl, waveformCanvas);
    }

    showModal('historyDetailModal');
}

function plotHistoryWaveform(audioUrl, canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const audio = new Audio(audioUrl);
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioCtx.createMediaElementSource(audio);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    analyser.connect(audioCtx.destination);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    function draw() {
        requestAnimationFrame(draw);
        analyser.getByteFrequencyData(dataArray);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const barWidth = (canvas.width / dataArray.length) * 2.5;
        let x = 0;
        for (let i = 0; i < dataArray.length; i += 1) {
            const barHeight = dataArray[i] / 255 * canvas.height;
            ctx.fillStyle = `rgba(0, 255, 136, ${dataArray[i] / 255})`;
            ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
            x += barWidth + 1;
        }
    }

    audio.play().catch(() => {});
    draw();
}

function deleteHistoryEntry(id) {
    detectionHistory.delete(id);
    if (typeof populateHistoryTable === 'function') populateHistoryTable();
    updateDashboardStats();
}

// ========================================
// CHECK AUTHENTICATION
// ========================================

function checkAuthentication() {
    const isDashboard = window.location.pathname.includes('dashboard') || 
                       window.location.pathname.includes('history') ||
                       window.location.pathname.includes('statistics') ||
                       window.location.pathname.includes('settings') ||
                       window.location.pathname.includes('profile');

    if (isDashboard && !authSystem.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }

    if (authSystem.isAuthenticated()) {
        const userAvatar = document.querySelector('.user-avatar');
        if (userAvatar) {
            userAvatar.textContent = authSystem.currentUser.avatar;
        }
    }
}

// ========================================
// SCROLL ANIMATIONS
// ========================================

function setupScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px',
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    document.querySelectorAll('.feature-card, .step, .testimonial-card').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
}

// ========================================
// MOBILE MENU
// ========================================

function initMobileMenu() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');

    if (!hamburger || !navMenu) return;

    hamburger.addEventListener('click', () => {
        navMenu.classList.toggle('active');
        hamburger.classList.toggle('active');
    });

    navMenu.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('active');
            hamburger.classList.remove('active');
        });
    });
}

// ========================================
// THEME TOGGLE
// ========================================

function initThemeToggle() {
    const themeToggle = document.querySelector('[data-action="toggleTheme"]');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            themeSystem.toggle();
            updateThemeIcon();
        });
    }

    updateThemeIcon();
}

function updateThemeIcon() {
    const themeIcon = document.querySelector('[data-action="toggleTheme"] i');
    if (themeIcon) {
        themeIcon.classList.toggle('fa-moon');
        themeIcon.classList.toggle('fa-sun');
    }
}

// ========================================
// EXPORT UTILITIES
// ========================================

function exportAsCSV() {
    const detections = detectionHistory.getAll();
    let csv = 'File Name,Result,Percentage,Confidence,Date\n';

    detections.forEach(d => {
        csv += `"${d.fileName}",${d.result},${d.percentage}%,${d.confidence}%,"${formatDate(d.date)}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `voice-detection-report-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);

    showToast('Report exported successfully', 'success');
}

// ========================================
// RESIZE HANDLER
// ========================================

window.addEventListener('resize', () => {
    if (window.innerWidth >= 1024) {
        const sidebar = document.querySelector('.sidebar');
        if (sidebar) {
            sidebar.classList.remove('show');
        }
    }
});

// ========================================
// GLOBAL HELPERS
// ========================================

window.showToast = showToast;
window.showModal = showModal;
window.hideModal = hideModal;
window.scrollToSection = scrollToSection;
window.exportAsCSV = exportAsCSV;
window.authSystem = authSystem;
window.detectionHistory = detectionHistory;
window.syncHistoryWithBackend = syncHistoryWithBackend;
window.themeSystem = themeSystem;
