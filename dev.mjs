import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiDir = path.join(__dirname, "apps", "api");
const webDir = path.join(__dirname, "apps", "web");

const pythonExe = path.join(apiDir, ".venv", "Scripts", "python.exe");
const nextBin = path.join(webDir, "node_modules", "next", "dist", "bin", "next");

console.log("\x1b[36m==================================================\x1b[0m");
console.log("\x1b[32m🚀 Starting ImageShare (Backend + Frontend)...\x1b[0m");
console.log("\x1b[36m==================================================\x1b[0m");

const apiProc = spawn(
  pythonExe,
  ["-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"],
  { cwd: apiDir, stdio: "inherit" }
);

const webProc = spawn(
  process.execPath,
  [nextBin, "dev", "-H", "0.0.0.0"],
  { cwd: webDir, stdio: "inherit" }
);

function shutdown() {
  apiProc.kill();
  webProc.kill();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
