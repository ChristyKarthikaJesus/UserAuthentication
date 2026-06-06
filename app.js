// ==========================================================================
// Authentication & Operations Control logic
// ==========================================================================

// Credentials
const CORRECT_PASSWORD = "admin123";
let clockInterval = null;

// DOM Elements
const authSection = document.getElementById("auth-section");
const dashboardSection = document.getElementById("dashboard-section");
const loginCard = document.getElementById("login-card");
const loginForm = document.getElementById("login-form");

const emailInput = document.getElementById("email-input");
const passwordInput = document.getElementById("password-input");
const togglePasswordBtn = document.getElementById("toggle-password");
const eyeIcon = document.getElementById("eye-icon");

// Error containers
const emailErrorContainer = document.getElementById("email-error-container");
const passwordErrorContainer = document.getElementById("password-error-container");

// Actions & Labels
const submitBtn = document.getElementById("submit-btn");
const btnSpinner = document.getElementById("btn-spinner");
const logoutBtn = document.getElementById("logout-btn");
const liveTimeText = document.getElementById("live-time");

const forgotPasswordLink = document.getElementById("forgot-password-link");
const signupLink = document.getElementById("signup-link");

// Audit & logs panel
const auditEmail = document.getElementById("audit-email");
const auditSessionId = document.getElementById("audit-session-id");
const delaySelector = document.getElementById("delay-selector");
const rotateKeyBtn = document.getElementById("rotate-key-btn");
const clearLogsBtn = document.getElementById("clear-logs");
const consoleLogs = document.getElementById("console-logs");
const toastContainer = document.getElementById("toast-container");

// ==========================================================================
// Initialization
// ==========================================================================
document.addEventListener("DOMContentLoaded", () => {
  // Setup Lucide Icons
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Restore authenticated session if exists
  const isAuthenticated = localStorage.getItem("nexus_auth_session") === "true";
  const savedEmail = localStorage.getItem("nexus_auth_email");
  
  if (isAuthenticated && savedEmail) {
    showDashboard(savedEmail, true); // skip animation on startup
  } else {
    showLogin();
  }

  // Event bindings
  loginForm.addEventListener("submit", handleLoginSubmit);
  togglePasswordBtn.addEventListener("click", togglePasswordVisibility);
  logoutBtn.addEventListener("click", handleLogout);
  rotateKeyBtn.addEventListener("click", handleRotateKey);
  clearLogsBtn.addEventListener("click", handleClearLogs);
  
  // Link helpers
  forgotPasswordLink.addEventListener("click", (e) => {
    e.preventDefault();
    createToast("Password Recovery", "A password reset code mock has been initialized.", "info");
  });
  
  signupLink.addEventListener("click", (e) => {
    e.preventDefault();
    createToast("Registration Gateway", "Registration is currently locked. Contact system administrators.", "warning");
  });

  // Clear inputs validation errors on type
  emailInput.addEventListener("input", () => {
    emailErrorContainer.style.display = "none";
  });
  passwordInput.addEventListener("input", () => {
    passwordErrorContainer.style.display = "none";
  });
});

// ==========================================================================
// Validation and Submission Handler
// ==========================================================================

/**
 * Validates formatting of emails
 */
function validateEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

/**
 * Handle Auth Login submissions
 */
function handleLoginSubmit(e) {
  e.preventDefault();
  
  const emailVal = emailInput.value.trim();
  const passwordVal = passwordInput.value.trim();
  
  let hasError = false;

  // Reset errors
  emailErrorContainer.style.display = "none";
  passwordErrorContainer.style.display = "none";

  // Check email
  if (!emailVal || !validateEmail(emailVal)) {
    emailErrorContainer.style.display = "flex";
    hasError = true;
  }

  // Check password
  if (!passwordVal) {
    passwordErrorContainer.querySelector("span").textContent = "Please enter your password.";
    passwordErrorContainer.style.display = "flex";
    hasError = true;
  }

  if (hasError) {
    triggerShake();
    return;
  }

  // Visual loading states
  setLoadingState(true);

  // Read current simulation delay setting
  const delay = parseInt(delaySelector?.value || "800", 10);
  
  setTimeout(() => {
    if (passwordVal === CORRECT_PASSWORD) {
      // Credentials accepted
      setLoadingState(false);
      
      const rememberMe = document.getElementById("remember-me").checked;
      if (rememberMe) {
        localStorage.setItem("nexus_auth_session", "true");
        localStorage.setItem("nexus_auth_email", emailVal);
      }
      
      // Submit successful check styles
      const btnText = submitBtn.querySelector(".btn-text");
      if (btnText) btnText.textContent = "Authorized";
      submitBtn.style.backgroundColor = "#16a34a"; // Success Green
      submitBtn.style.borderColor = "#16a34a";
      
      setTimeout(() => {
        showDashboard(emailVal, false);
        // Restore login state
        if (btnText) btnText.textContent = "Login";
        submitBtn.style.backgroundColor = "";
        submitBtn.style.borderColor = "";
        emailInput.value = "";
        passwordInput.value = "";
      }, 600);
      
    } else {
      // Credentials rejected
      setLoadingState(false);
      passwordErrorContainer.querySelector("span").textContent = "Access Denied: Incorrect password.";
      passwordErrorContainer.style.display = "flex";
      triggerShake();
      passwordInput.value = "";
      passwordInput.focus();
    }
  }, delay);
}

/**
 * Handle disconnect logouts
 */
function handleLogout() {
  localStorage.removeItem("nexus_auth_session");
  localStorage.removeItem("nexus_auth_email");
  
  if (clockInterval) {
    clearInterval(clockInterval);
  }

  dashboardSection.classList.remove("active");
  
  setTimeout(() => {
    dashboardSection.style.display = "none";
    authSection.style.display = "block";
    authSection.offsetHeight; // force reflow
    authSection.classList.add("active");
    
    createToast("Disconnected", "Nexus workspace session closed.", "info");
  }, 300);
}

// ==========================================================================
// View Controllers & Animation Handlers
// ==========================================================================

function setLoadingState(isLoading) {
  const btnText = submitBtn.querySelector(".btn-text");
  
  if (isLoading) {
    submitBtn.disabled = true;
    emailInput.disabled = true;
    passwordInput.disabled = true;
    btnSpinner.style.display = "inline-block";
    if (btnText) btnText.textContent = "Verifying...";
  } else {
    submitBtn.disabled = false;
    emailInput.disabled = false;
    passwordInput.disabled = false;
    btnSpinner.style.display = "none";
    if (btnText) btnText.textContent = "Login";
  }
}

function showLogin() {
  dashboardSection.style.display = "none";
  dashboardSection.classList.remove("active");
  authSection.style.display = "block";
  authSection.offsetHeight;
  authSection.classList.add("active");
  emailInput.focus();
}

function showDashboard(email, skipAnimations = false) {
  const transitionTime = skipAnimations ? 0 : 300;
  
  authSection.classList.remove("active");
  
  setTimeout(() => {
    authSection.style.display = "none";
    dashboardSection.style.display = "block";
    dashboardSection.offsetHeight;
    dashboardSection.classList.add("active");
    
    // Set view variables
    auditEmail.textContent = email;
    generateSessionDetails();
    startClock();
    
    // Console logs initialization
    handleClearLogs();
    writeLog("system", `[SYSTEM] Connection handshake established.`);
    writeLog("success", `[SUCCESS] Authorized account: ${email}`);
    
    createToast("Access Granted", "Security credentials authenticated successfully.", "success");
  }, transitionTime);
}

function togglePasswordVisibility() {
  const isPassword = passwordInput.getAttribute("type") === "password";
  
  if (isPassword) {
    passwordInput.setAttribute("type", "text");
    eyeIcon.setAttribute("data-lucide", "eye-off");
  } else {
    passwordInput.setAttribute("type", "password");
    eyeIcon.setAttribute("data-lucide", "eye");
  }
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function triggerShake() {
  loginCard.classList.add("shake");
  setTimeout(() => {
    loginCard.classList.remove("shake");
  }, 400);
}

// ==========================================================================
// Operations Controls
// ==========================================================================

function startClock() {
  updateClock();
  clockInterval = setInterval(updateClock, 1000);
}

function updateClock() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  
  liveTimeText.textContent = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function generateSessionDetails() {
  const randSession = "nexus_session_" + Math.random().toString(36).substring(2, 10);
  auditSessionId.textContent = randSession;
}

function writeLog(type, text) {
  const timestamp = new Date().toLocaleTimeString();
  const logLine = document.createElement("div");
  logLine.className = `log-line ${type}`;
  logLine.textContent = `[${timestamp}] ${text}`;
  
  consoleLogs.appendChild(logLine);
  consoleLogs.scrollTop = consoleLogs.scrollHeight;
}

function handleRotateKey() {
  writeLog("info", "[ACTION] Rotating session encryption vectors...");
  rotateKeyBtn.disabled = true;
  
  const originalHtml = rotateKeyBtn.innerHTML;
  rotateKeyBtn.innerHTML = `<i data-lucide="refresh-cw" class="spin"></i><span>Updating...</span>`;
  if (window.lucide) window.lucide.createIcons();

  setTimeout(() => {
    const newToken = "nexus_tok_" + Math.random().toString(36).substring(2, 12);
    writeLog("success", `[SUCCESS] Security vector updated: ${newToken}`);
    auditSessionId.textContent = newToken;
    
    rotateKeyBtn.disabled = false;
    rotateKeyBtn.innerHTML = originalHtml;
    if (window.lucide) window.lucide.createIcons();
    
    createToast("Security Rotation", "Auth tokens rotated successfully.", "success");
  }, 1000);
}

function handleClearLogs() {
  consoleLogs.innerHTML = "";
  writeLog("system", "[SYSTEM] Operations log cleared. Monitoring active...");
}

// ==========================================================================
// Toast Notifications
// ==========================================================================

function createToast(title, message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  
  let iconName = "info";
  if (type === "success") iconName = "check-circle";
  if (type === "warning") iconName = "alert-triangle";
  
  toast.innerHTML = `
    <i data-lucide="${iconName}" class="toast-icon"></i>
    <div>
      <div class="toast-message" style="font-weight: 600; margin-bottom: 2px;">${title}</div>
      <div class="toast-message" style="font-size: 0.75rem; color: var(--text-muted);">${message}</div>
    </div>
  `;
  
  toastContainer.appendChild(toast);
  if (window.lucide) {
    window.lucide.createIcons();
  }
  
  // Slide out and remove
  setTimeout(() => {
    toast.classList.add("removing");
    setTimeout(() => {
      toast.remove();
    }, 250);
  }, 3500);
}
