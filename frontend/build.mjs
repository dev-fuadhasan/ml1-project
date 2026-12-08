import { mkdir, copyFile, writeFile } from "node:fs/promises";
const value = process.env.API_BASE_URL || (process.env.VERCEL ? "" : "http://127.0.0.1:8000");
if (!value) throw new Error("Set API_BASE_URL in Vercel environment variables.");
const url = new URL(value);
if (!["http:", "https:"].includes(url.protocol) || url.pathname !== "/" || url.search || url.hash || url.username || url.password) throw new Error("API_BASE_URL must be a base HTTP(S) URL without a path.");
if (process.env.VERCEL && url.protocol !== "https:") throw new Error("Use the HTTPS Northflank URL.");
await mkdir("dist", { recursive: true });
for (const file of ["index.html", "style.css", "app.js", "icon.svg"]) await copyFile(file, "dist/" + file);
await writeFile("dist/config.js", "window.API_BASE_URL = " + JSON.stringify(url.origin) + ";\n");
