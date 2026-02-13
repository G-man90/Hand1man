document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("adminLoginForm");
  if (!form || !window.HandimanApp) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      const user = window.HandimanApp.signInWithPassword({
        email: document.getElementById("adminEmail").value.trim(),
        password: document.getElementById("adminPassword").value,
        expectedRole: "admin"
      });
      if (user.role !== "admin") {
        throw new Error("This account is not an admin account.");
      }
      window.location.href = "./dashboard.html";
    } catch (error) {
      alert(error.message || "Unable to login.");
    }
  });
});
