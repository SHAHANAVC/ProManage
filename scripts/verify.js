import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

console.log("\n==========================================");
console.log("🔍 Running Pre-Push Project Verification...");
console.log("==========================================\n");

// 1. Frontend verification (Vite production build across all modules)
console.log("📦 1/3 Checking Frontend (Vite Production Build)...");
try {
  const frontendDir = fs.existsSync(path.join(rootDir, "frontend"))
    ? path.join(rootDir, "frontend")
    : path.join(rootDir, "login");
  const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
  execSync(`${npmCmd} run build`, {
    cwd: frontendDir,
    stdio: "inherit",
  });
  console.log("✅ Frontend build check PASSED!\n");
} catch (error) {
  console.error("\n❌ Frontend build check FAILED! Please fix the errors above.\n");
  process.exit(1);
}

// 2. Backend verification (Node syntax check on all JS files)
console.log("⚙️  2/3 Checking Backend JS Syntax...");
try {
  const serverDir = path.join(rootDir, "server");
  const directoriesToCheck = [
    serverDir,
    path.join(serverDir, "controllers"),
    path.join(serverDir, "routes"),
    path.join(serverDir, "models"),
    path.join(serverDir, "middleware"),
    path.join(serverDir, "services"),
    path.join(serverDir, "validators"),
    path.join(serverDir, "utils"),
  ];

  let checkedCount = 0;
  for (const dir of directoriesToCheck) {
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir);
    for (const file of files) {
      if (file.endsWith(".js")) {
        const filePath = path.join(dir, file);
        execSync(`node --check "${filePath}"`, { stdio: "pipe" });
        checkedCount++;
      }
    }
  }
  console.log(`✅ Backend syntax check PASSED (${checkedCount} files checked)!\n`);
} catch (error) {
  console.error("\n❌ Backend syntax check FAILED in file:", error.message, "\n");
  process.exit(1);
}

// 3. Backend Integration & Security Tests
console.log("🧪 3/3 Running Backend API & Security Tests...");
try {
  const serverDir = path.join(rootDir, "server");
  execSync(`node --test tests/api.test.js`, {
    cwd: serverDir,
    stdio: "inherit",
    env: { ...process.env, NODE_ENV: "test" },
  });
  console.log("✅ Backend API & Security Tests PASSED!\n");
} catch (error) {
  console.error("\n❌ Backend API & Security Tests FAILED!\n");
  process.exit(1);
}

console.log("==========================================");
console.log("🎉 ALL CHECKS PASSED! Code is safe to push.");
console.log("==========================================\n");
