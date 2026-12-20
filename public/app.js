const API = "http://localhost:3000/api";
let mode = "login",
  user = null;
function toast(t) {
  const e = document.getElementById("toast");
  e.textContent = t;
  e.className = "toast";
  setTimeout(() => (e.className = ""), 3200);
}
function showAuth(m) {
  mode = m;

  document.getElementById("auth").classList.remove("hidden");

  document.getElementById("authTitle").textContent =
    m === "login" ? "Login to CampusPay" : "Create student account";

  document
    .getElementById("registerFields")
    .classList.toggle("hidden", m !== "register");

  document.getElementById("authSwitch").innerHTML =
    m === "login"
      ? `New student? <a onclick="showAuth('register')">Create account</a>`
      : `Already registered? <a onclick="showAuth('login')">Login</a>`;

  document.getElementById("authSubmit").textContent =
    m === "login" ? "Login" : "Create account";
}
function closeAuth() {
  document.getElementById("auth").classList.add("hidden");
}
async function api(path, options = {}) {
  const r = await fetch(API + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const d = await r.json();
  if (!r.ok) throw Error(d.error || "Request failed");
  return d;
}
document.getElementById("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    let data;
    if (mode === "register") {
      data = await api("/register", {
        method: "POST",
        body: JSON.stringify({
          name: document.getElementById("name").value.trim(),
          usn: document.getElementById("usn").value.trim(),
          email: document.getElementById("identity").value.trim(),
          password: document.getElementById("password").value,
        }),
      });
    } else {
      data = await api("/login", {
        method: "POST",
        body: JSON.stringify({
          identity: identity.value,
          password: password.value,
        }),
      });
    }
    user = data.user;
    closeAuth();
    document.getElementById("landing").classList.add("hidden");
    document.querySelector(".features").classList.add("hidden");
    document.getElementById("navlinks").innerHTML =
      `<span>${user.name}</span> <button class="link" onclick="logout()">Logout</button>`;
    user.role === "admin" ? adminView() : dashboard();
  } catch (err) {
    toast(err.message);
  }
});
function logout() {
  user = null;
  location.reload();
}
async function dashboard() {
  const app = document.getElementById("appview");
  app.classList.remove("hidden");
  app.innerHTML =
    '<div class="dash"><h1>Hi, ' +
    escapeHtml(user.name) +
    ' 👋</h1><p class="muted">USN: ' +
    escapeHtml(user.usn) +
    ' · Your fee overview</p><div id="stats" class="stats"></div><h2>My fee items</h2><div id="fees" class="panel">Loading fees…</div><h2>Payment history</h2><div id="history" class="panel">Loading…</div></div>';
  try {
    const d = await api("/fees/" + user.id);
    const total = d.fees.reduce((s, f) => s + f.total, 0),
      paid = d.fees.reduce((s, f) => s + f.paid, 0);
    document.getElementById("stats").innerHTML =
      stat("Total fees", total) +
      stat("Paid", paid) +
      stat("Remaining", total - paid);
    document.getElementById("fees").innerHTML = d.fees.length
      ? d.fees
          .map(
            (f) =>
              `<div class="fee-row"><div><b>${escapeHtml(f.title)}</b><p>Due: ${f.dueDate} · Total ₹${f.total.toFixed(2)} · Paid ₹${f.paid.toFixed(2)} · Balance ₹${(f.total - f.paid).toFixed(2)}</p></div>${f.total - f.paid > 0 ? `<button class="primary mini" onclick="payFee(${f.id},${f.total - f.paid})">Pay demo fee</button>` : '<span class="badge">PAID</span>'}<button class="link" onclick="qrFee('${location.origin}/?fee=${f.id}')">QR link</button></div>`,
          )
          .join("")
      : "No fees assigned yet. Ask account staff.";
    document.getElementById("history").innerHTML = d.payments.length
      ? `<div class="tablewrap"><table><tr><th>Fee</th><th>Amount</th><th>Date</th><th>Transaction ID</th><th>Status</th></tr>${d.payments.map((p) => `<tr><td>${escapeHtml((d.fees.find((f) => f.id === p.feeId) || {}).title || "Fee")}</td><td>₹${p.amount.toFixed(2)}</td><td>${new Date(p.date).toLocaleString()}</td><td>${p.transactionId}</td><td>${p.status}</td></tr>`).join("")}</table></div>`
      : "No payments recorded yet.";
  } catch (e) {
    toast(e.message);
  }
}
function stat(label, value) {
  return `<div><small>${label}</small><h2>₹${value.toFixed(2)}</h2></div>`;
}
async function payFee(id, balance) {
  const amount = prompt(
    "Enter amount to pay (demo only). Remaining ₹" + balance,
    balance,
  );
  if (amount === null) return;
  try {
    const d = await api("/fees/" + id + "/pay", {
      method: "POST",
      body: JSON.stringify({ userId: user.id, amount: Number(amount) }),
    });
    toast(d.message);
    dashboard();
  } catch (e) {
    toast(e.message);
  }
}
function qrFee(url) {
  alert(
    "QR link feature placeholder in this starter. The fee payment page is available after login. For a generated QR image, we can add a QR library next.",
  );
}
async function adminView() {
  const app = document.getElementById("appview");
  app.classList.remove("hidden");
  app.innerHTML = `<div class="dash"><h1>Admin dashboard</h1><p class="muted">Manage student accounts, fee assignments and payments.</p><div class="admin-grid"><div class="panel"><h2>Add student</h2><form id="studentForm"><label>Name</label><input id="sname" required><label>USN</label><input id="susn" required><label>Email</label><input id="semail" type="email" required><button class="primary full">Add student</button></form><p class="hint">Temporary password: Student@123</p></div><div class="panel"><h2>Assign fee</h2><form id="feeForm"><label>Student</label><select id="studentSelect"></select><label>Fee title</label><input id="ftitle" placeholder="College fee / Bus fee" required><label>Amount ₹</label><input id="ftotal" type="number" min="1" required><label>Due date</label><input id="fdate" type="date" required><button class="primary full">Assign fee</button></form></div></div><h2>Fee ledger</h2><div id="ledger" class="panel">Loading…</div><h2>Recent payments</h2><div id="payments" class="panel"></div></div>`;
  await refreshAdmin();
}
async function refreshAdmin() {
  const d = await api("/admin/overview");
  document.getElementById("studentSelect").innerHTML = d.students
    .map(
      (s) =>
        `<option value="${s.id}">${escapeHtml(s.name)} (${escapeHtml(s.usn)})</option>`,
    )
    .join("");
  document.getElementById("ledger").innerHTML = d.fees.length
    ? `<div class="tablewrap"><table><tr><th>Student ID</th><th>Fee</th><th>Total</th><th>Due</th></tr>${d.fees.map((f) => `<tr><td>${f.userId}</td><td>${escapeHtml(f.title)}</td><td>₹${f.total}</td><td>${f.dueDate}</td></tr>`).join("")}</table></div>`
    : "No fee records yet.";
  document.getElementById("payments").innerHTML = d.payments.length
    ? d.payments
        .map((p) => `<p>₹${p.amount} · ${p.transactionId} · ${p.status}</p>`)
        .join("")
    : "No payments yet.";
  document.getElementById("studentForm").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api("/admin/student", {
        method: "POST",
        body: JSON.stringify({
          name: document.getElementById("name").value,
          usn: document.getElementById("usn").value,
          email: document.getElementById("identity").value,
          password: document.getElementById("password").value,
        }),
      });
      toast("Student added!");
      refreshAdmin();
    } catch (x) {
      toast(x.message);
    }
  };
  document.getElementById("feeForm").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api("/admin/fee", {
        method: "POST",
        body: JSON.stringify({
          userId: studentSelect.value,
          title: ftitle.value,
          total: ftotal.value,
          dueDate: fdate.value,
        }),
      });
      toast("Fee assigned!");
      refreshAdmin();
    } catch (x) {
      toast(x.message);
    }
  };
}
function escapeHtml(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
