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
        return users ? JSON.parse(users) : [
            { id: 1, email: 'demo@voicedetector.com', password: 'Demo@123', name: 'Demo User', avatar: 'DU' },
        ];
    }

    saveUsers() {
        localStorage.setItem('voiceDetectorUsers', JSON.stringify(this.users));
    }

    loadCurrentUser() {
        const user = localStorage.getItem('voiceDetectorCurrentUser');
        return user ? JSON.parse(user) : null;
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
        const user = this.users.find(u => u.email === email && u.password === password);

        if (!user) {
            return { success: false, message: 'Invalid email or password' };
        }

        this.saveCurrentUser({ ...user, password: undefined });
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

// ========================================
// DETECTION HISTORY SYSTEM
// ========================================

class DetectionHistory {
    constructor() {
        this.detections = this.load();
    }

    load() {
        const data = localStorage.getItem('voiceDetectorHistory');
        return data ? JSON.parse(data) : [];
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

    // Setup profile menu
    const userMenu = document.querySelector('.user-menu');
    if (userMenu) {
        userMenu.addEventListener('click', () => {
            showModal('userProfileModal');
        });
    }

    // Setup logout button
    const logoutBtn = document.querySelector('[data-action="logout"]');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            authSystem.logout();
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
            handleFileUpload(e.dataTransfer.files[0]);
        });

        uploadInput.addEventListener('change', (e) => {
            handleFileUpload(e.target.files[0]);
        });
    }

    if (recordBtn) {
        recordBtn.addEventListener('click', startRecording);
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

function handleFileUpload(file) {
    if (!file) return;

    if (!file.type.startsWith('audio/')) {
        showToast('Please upload an audio file', 'error');
        return;
    }

    const uploadArea = document.querySelector('.upload-area');
    uploadArea.innerHTML = '<div class="loading-spinner"></div><p>Analyzing audio...</p>';

    setTimeout(async () => {
        let backendResult = null;
        try {
            backendResult = await detectAudioBackend(file);
        } catch (error) {
            console.warn('Backend unavailable, falling back to local detection.', error);
        }

        let fakePercentage;
        let realPercentage;
        let confidence;
        let resultType;
        let threat;

        if (backendResult && backendResult.result) {
            resultType = backendResult.result;
            fakePercentage = backendResult.percentage;
            realPercentage = 100 - fakePercentage;
            confidence = backendResult.confidence;
            threat = backendResult.threat;
            showToast('Backend detection completed successfully.', 'success');
        } else {
            fakePercentage = Math.floor(Math.random() * 40) + 60;
            realPercentage = 100 - fakePercentage;
            confidence = Math.floor(Math.random() * 15) + 85;
            resultType = fakePercentage > 50 ? 'fake' : 'real';
            threat = resultType === 'fake' ? 'high' : 'low';
            showToast('Running demo detection locally.', 'info');
        }

        detectionHistory.add({
            fileName: file.name,
            fileSize: (file.size / 1024).toFixed(2),
            result: resultType,
            percentage: fakePercentage,
            confidence: confidence,
            duration: Math.floor(Math.random() * 300) + 10,
            threat,
        });

        showDetectionResult(fakePercentage, realPercentage, confidence);
        updateDashboardStats();

        setTimeout(() => {
            uploadArea.innerHTML = `
                <i class="fas fa-cloud-upload-alt"></i>
                <p>Drag and drop audio files here</p>
                <p class="text-muted">or click to select files</p>
                <input type="file" accept="audio/*" style="display: none;">
            `;
            initDetectionUpload();
        }, 2000);
    }, 2000);
}

function startRecording() {
    showToast('Recording started... (Demo only)', 'info');
    // Simulate recording
    setTimeout(() => {
        showToast('Recording completed', 'success');
    }, 3000);
}

function showDetectionResult(fakePercent, realPercent, confidence) {
    const resultBox = document.querySelector('.result-box');
    if (!resultBox) return;

    const isFake = fakePercent > 50;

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
