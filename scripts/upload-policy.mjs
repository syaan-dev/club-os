import { readFile } from "node:fs/promises";
import { basename, extname } from "node:path";

const [, , localFilePath, remotePathArg, contentTypeArg] = process.argv;

if (!localFilePath || !remotePathArg) {
  console.error(
    "Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/upload-policy.mjs <local-file> <remote-path> [content-type]",
  );
  console.error(
    "Example: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/upload-policy.mjs docs/legal/public/terms.html terms.html text/html; charset=utf-8",
  );
  process.exit(1);
}

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env var.");
  process.exit(1);
}

const bucket = process.env.SUPABASE_STORAGE_BUCKET || "public-docs";
const remotePath = remotePathArg.replace(/^\/+/, "");
const contentType =
  contentTypeArg ||
  (extname(localFilePath).toLowerCase() === ".html"
    ? "text/html; charset=utf-8"
    : "application/octet-stream");

const fileBytes = await readFile(localFilePath);
const uploadUrl = `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/${bucket}/${remotePath}`;

const response = await fetch(uploadUrl, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${serviceRoleKey}`,
    apikey: serviceRoleKey,
    "Content-Type": contentType,
    "x-upsert": "true",
  },
  body: fileBytes,
});

const responseText = await response.text();

if (!response.ok) {
  console.error(`Upload failed for ${basename(localFilePath)} -> ${remotePath}`);
  console.error(`Status: ${response.status} ${response.statusText}`);
  console.error(responseText);
  process.exit(1);
}

console.log(`Uploaded ${basename(localFilePath)} to ${uploadUrl}`);
console.log(`Content-Type: ${contentType}`);


/**
 * Example command:
 * SUPABASE_URL="https://<project-ref>.supabase.co" \
 * SUPABASE_SERVICE_ROLE_KEY="<service-role-key>" \
 * node scripts/upload-policy.mjs docs/legal/public/privacy.html privacy.html "text/html; charset=utf-8"
 */