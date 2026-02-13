const tabs = {
  login: document.getElementById("loginTab"),
  signup: document.getElementById("signupTab")
};

const forms = {
  login: document.getElementById("loginForm"),
  signup: document.getElementById("signupForm")
};

const signupRole = document.getElementById("signupRole");
const providerFields = document.getElementById("providerFields");
const businessNameWrap = document.getElementById("businessNameWrap");

document.addEventListener("DOMContentLoaded", () => {
  setupTabs();
  setupSignupRoleFields();
  setupQueryDefaults();
  bindForms();
  initGoogleSignIn();
});

function setupTabs() {
  tabs.login.addEventListener("click", () => switchTab("login"));
  tabs.signup.addEventListener("click", () => switchTab("signup"));
}

function switchTab(mode) {
  const isLogin = mode === "login";
  tabs.login.classList.toggle("active", isLogin);
  tabs.signup.classList.toggle("active", !isLogin);
  forms.login.classList.toggle("hidden", !isLogin);
  forms.signup.classList.toggle("hidden", isLogin);
}

function setupSignupRoleFields() {
  signupRole.addEventListener("change", updateRoleFields);
  updateRoleFields();
}

function updateRoleFields() {
  const provider = signupRole.value === "provider";
  providerFields.classList.toggle("hidden", !provider);
  businessNameWrap.classList.toggle("hidden", !provider);
}

function setupQueryDefaults() {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get("mode");
  const role = params.get("role");

  if (mode === "signup") {
    switchTab("signup");
  }
  if (role === "provider") {
    signupRole.value = "provider";
    updateRoleFields();
  }
}

function bindForms() {
  forms.login.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    try {
      const user = window.HandimanApp.signInWithPassword({ email, password });
      redirectAfterAuth(user);
    } catch (error) {
      alert(error.message || "Unable to login.");
    }
  });

  forms.signup.addEventListener("submit", (event) => {
    event.preventDefault();
    const role = signupRole.value;
    const selectedServices = Array.from(
      document.querySelectorAll(".provider-service:checked")
    ).map((input) => input.value);

    try {
      const user = window.HandimanApp.createUser({
        name: document.getElementById("signupName").value.trim(),
        phone: document.getElementById("signupPhone").value.trim(),
        email: document.getElementById("signupEmail").value.trim(),
        password: document.getElementById("signupPassword").value,
        role,
        businessName: document.getElementById("businessName").value.trim(),
        services: selectedServices
      });
      redirectAfterAuth(user);
    } catch (error) {
      alert(error.message || "Unable to create account.");
    }
  });
}

function initGoogleSignIn() {
  const note = document.getElementById("googleNote");
  const button = document.getElementById("googleButton");
  const clientId = window.HANDIMAN_GOOGLE_CLIENT_ID;

  if (!clientId) {
    note.textContent =
      "Google login is ready but needs your Google OAuth Client ID in SubPages/shared/google-config.js.";
    return;
  }

  const waitForGoogle = setInterval(() => {
    if (!window.google || !window.google.accounts || !window.google.accounts.id) return;
    clearInterval(waitForGoogle);
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: onGoogleCredential
    });
    window.google.accounts.id.renderButton(button, {
      theme: "outline",
      size: "large",
      width: "300"
    });
    note.textContent = "Google sign-in enabled.";
  }, 100);
}

function onGoogleCredential(response) {
  const roleHint = tabs.signup.classList.contains("active")
    ? signupRole.value
    : "user";

  try {
    const user = window.HandimanApp.signInWithGoogleToken(response.credential, roleHint);
    redirectAfterAuth(user);
  } catch (error) {
    alert(error.message || "Google sign-in failed.");
  }
}

function redirectAfterAuth(user) {
  const params = new URLSearchParams(window.location.search);
  const redirect = params.get("redirect");

  if (redirect) {
    window.location.href = redirect;
    return;
  }

  if (user.role === "provider") {
    window.location.href = "../Provider/dashboard.html";
    return;
  }

  if (user.role === "admin") {
    window.location.href = "../Admin/dashboard.html";
    return;
  }

  window.location.href = "../../handiman.html";
}
