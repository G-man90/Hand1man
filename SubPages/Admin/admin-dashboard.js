document.addEventListener("DOMContentLoaded", () => {
  if (!window.HandimanPortal || !window.HandimanApp) return;
  const user = window.HandimanPortal.requireAuth({ roles: ["admin"] });
  if (!user) return;
  renderAdminDashboard(user);
});

function renderAdminDashboard(user) {
  const host = document.getElementById("adminContent");
  if (!host) return;

  const requests = window.HandimanApp.getRequests();
  const users = window.HandimanApp.getUsers();
  const providers = window.HandimanApp.getProviders();

  host.innerHTML = `
    <div class="grid cols-3">
      <div class="card kpi"><span class="muted">Total Requests</span><strong>${requests.length}</strong></div>
      <div class="card kpi"><span class="muted">Users</span><strong>${users.length}</strong></div>
      <div class="card kpi"><span class="muted">Providers</span><strong>${providers.length}</strong></div>
    </div>
    <section class="card">
      <h3>Request Supervision</h3>
      ${renderRequestsTable(requests, providers)}
    </section>
    <section class="card">
      <h3>User Accounts</h3>
      ${renderUsersTable(users)}
    </section>
  `;
}

function renderRequestsTable(requests, providers) {
  if (!requests.length) return `<div class="empty">No requests yet.</div>`;
  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Service</th>
            <th>Customer</th>
            <th>Status</th>
            <th>Assign Provider</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${requests
            .map((request) => {
              const options = providers
                .filter((provider) => provider.services.includes(request.service))
                .map(
                  (provider) =>
                    `<option value="${provider.id}" ${
                      request.assignedProviderId === provider.id ? "selected" : ""
                    }>${escapeHtml(provider.name)}</option>`
                )
                .join("");

              return `
                <tr>
                  <td>${escapeHtml(request.serviceLabel)}</td>
                  <td>${escapeHtml(request.createdByName)}</td>
                  <td>
                    <select data-status-select="${request.id}">
                      ${renderStatusOptions(request.status)}
                    </select>
                  </td>
                  <td>
                    <select data-provider-select="${request.id}">
                      <option value="">Unassigned</option>
                      ${options}
                    </select>
                  </td>
                  <td>
                    <button class="btn" data-apply-request="${request.id}">Apply</button>
                  </td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderStatusOptions(current) {
  const statuses = ["pending", "matched", "in_progress", "completed", "cancelled"];
  return statuses
    .map(
      (status) =>
        `<option value="${status}" ${current === status ? "selected" : ""}>${status}</option>`
    )
    .join("");
}

function renderUsersTable(users) {
  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          ${users
            .map(
              (user) => `
            <tr>
              <td>${escapeHtml(user.name)}</td>
              <td>${escapeHtml(user.email)}</td>
              <td>${escapeHtml(user.role)}</td>
              <td>${window.HandimanPortal.formatDate(user.createdAt)}</td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

document.addEventListener("click", (event) => {
  const applyButton = event.target.closest("[data-apply-request]");
  if (!applyButton || !window.HandimanApp) return;

  const requestId = applyButton.dataset.applyRequest;
  const statusSelect = document.querySelector(`[data-status-select="${requestId}"]`);
  const providerSelect = document.querySelector(`[data-provider-select="${requestId}"]`);
  const status = statusSelect ? statusSelect.value : "pending";
  const providerId = providerSelect ? providerSelect.value : "";

  try {
    if (providerId) {
      window.HandimanApp.assignProvider({
        requestId,
        providerId,
        status,
        actor: "Admin",
        message: "Admin updated status and assignment."
      });
    } else {
      window.HandimanApp.updateRequestStatus({
        requestId,
        status,
        actor: "Admin",
        message: "Admin updated request status."
      });
    }
    window.location.reload();
  } catch (error) {
    alert(error.message || "Unable to apply update.");
  }
});

function escapeHtml(value) {
  return window.HandimanPortal.escapeHtml(value);
}
