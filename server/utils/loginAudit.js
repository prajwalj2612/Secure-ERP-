const fs = require("fs");
const path = require("path");

const exportDirectory = path.join(__dirname, "..", "exports");

function ensureExportDirectory() {
  if (!fs.existsSync(exportDirectory)) {
    fs.mkdirSync(exportDirectory, { recursive: true });
  }
}

function escapeCsv(value) {
  const normalized = String(value ?? "");
  if (normalized.includes(",") || normalized.includes('"') || normalized.includes("\n")) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }

  return normalized;
}

function appendLoginAudit(user) {
  if (!["student", "faculty"].includes(user.role)) {
    return;
  }

  ensureExportDirectory();

  const fileName = user.role === "student" ? "student-logins.csv" : "faculty-logins.csv";
  const filePath = path.join(exportDirectory, fileName);
  const headers = ["userId", "name", "email", "role", "department", "loginAt"];
  const row = [
    user._id,
    user.name,
    user.email,
    user.role,
    user.department || "",
    new Date().toISOString(),
  ];

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, `${headers.join(",")}\n`, "utf8");
  }

  fs.appendFileSync(filePath, `${row.map(escapeCsv).join(",")}\n`, "utf8");
}

module.exports = { appendLoginAudit };
