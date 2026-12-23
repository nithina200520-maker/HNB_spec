import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";
import { SURPRISE_HTML } from "./surprise-markup.mjs";

const STORE_NAME = "halarshi-auth";
const RECORD_KEY = "password_record";
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24;
const FAIL_DELAY_MS = 450;
const LATEST_APP_VERSION_CODE = 4;
const LATEST_APP_VERSION_NAME = "1.3";
const LATEST_APK_URL =
  "https://github.com/nithina200520-maker/HNB_spec/releases/latest/download/Halarshi.apk";
const ANDROID_APP_ORIGIN = "https://appassets.androidplatform.net";
const ALLOWED_ORIGINS = new Set([
  "https://halarshianu.netlify.app",
  ANDROID_APP_ORIGIN,
]);

const LEGACY_APP_UPDATE_HTML = `<div id="appUpdateGate" class="auth-gate" role="dialog" aria-modal="true" aria-labelledby="updateTitle" style="z-index:20;">
  <div class="auth-card">
    <div class="auth-sub">App Update Available</div>
    <h2 class="nm auth-title" id="updateTitle">Halarshi</h2>
    <p class="auth-desc">Update to v${LATEST_APP_VERSION_NAME} for instant offline video playback. If Android says "package conflicts with an existing package", uninstall this old app once first, then install the downloaded Halarshi.apk (your password stays the same).</p>
    <div class="auth-actions" style="margin-top:4px;">
      <a class="btn auth-submit" href="${LATEST_APK_URL}" style="display:inline-flex;align-items:center;justify-content:center;text-decoration:none;">Update App ✦</a>
      <button class="auth-link" type="button" onclick="var g=document.getElementById('appUpdateGate');if(g)g.remove();">Continue →</button>
    </div>
  </div>
</div>`;

function buildAppHtml(req, body, env) {
  const latestCode = Number(env.LATEST_APP_VERSION_CODE) || LATEST_APP_VERSION_CODE;
  const origin = req?.headers?.get("origin") || "";
  const clientVersion = Number(body?.appVersion || 0);
  if (origin === ANDROID_APP_ORIGIN && clientVersion < latestCode) {
    return `${LEGACY_APP_UPDATE_HTML}\n${SURPRISE_HTML}`;
  }
  return SURPRISE_HTML;
}

function corsHeaders(req) {
  const origin = req?.headers?.get("origin") || "";
  if (!ALLOWED_ORIGINS.has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

function jsonResponse(payload, status = 200, req = null) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(req),
    },
  });
}

function sha256(value) {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function safeEqual(a, b) {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function verifyScrypt(password, record) {
  if (!record || typeof record.salt !== "string" || typeof record.hash !== "string") {
    return false;
  }
  const actual = crypto.scryptSync(password, record.salt, 64);
  const expected = Buffer.from(record.hash, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function deriveSigningKey(adminSecret) {
  return crypto.createHmac("sha256", adminSecret).update("halarshi-session-key").digest();
}

function signToken(version, signingKey) {
  const payload = Buffer.from(
    JSON.stringify({ v: version, exp: Date.now() + TOKEN_TTL_MS }),
    "utf8"
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", signingKey).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token, expectedVersion, signingKey) {
  if (typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac("sha256", signingKey)
    .update(payloadB64)
    .digest("base64url");
  if (!safeEqual(sigB64, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    return (
      typeof parsed.v === "number" &&
      parsed.v === expectedVersion &&
      typeof parsed.exp === "number" &&
      parsed.exp > Date.now()
    );
  } catch {
    return false;
  }
}

async function sleep(ms) {
  if (ms > 0) {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }
}

async function readPasswordRecord(store) {
  try {
    return (await store.get(RECORD_KEY, { type: "json" })) || null;
  } catch {
    return null;
  }
}

/**
 * Creates the auth handler with injectable store/env/delay for testability.
 */
export function createAuthHandler({
  getAuthStore = () => getStore({ name: STORE_NAME, consistency: "strong" }),
  getEnv = () => process.env,
  failDelayMs = FAIL_DELAY_MS,
} = {}) {
  return async function authHandler(req) {
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(req) });
    }
    if (req.method !== "POST") {
      return jsonResponse({ ok: false, error: "Method not allowed." }, 405, req);
    }

    let body;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ ok: false, error: "Invalid request payload." }, 400, req);
    }

    const env = getEnv();
    const action = body?.action;

    if (action === "version") {
      return jsonResponse(
        {
          ok: true,
          latestVersionCode: Number(env.LATEST_APP_VERSION_CODE) || LATEST_APP_VERSION_CODE,
          latestVersionName: env.LATEST_APP_VERSION_NAME || LATEST_APP_VERSION_NAME,
          apkUrl: env.LATEST_APK_URL || LATEST_APK_URL,
        },
        200,
        req
      );
    }

    const adminSecret = typeof env.ADMIN_SECRET_KEY === "string" ? env.ADMIN_SECRET_KEY.trim() : "";
    const initialPassword = typeof env.SITE_PASSWORD === "string" ? env.SITE_PASSWORD.trim() : "";

    if (!adminSecret) {
      return jsonResponse(
        {
          ok: false,
          error:
            "Server setup incomplete: add ADMIN_SECRET_KEY (and optionally SITE_PASSWORD) in Netlify Environment variables and redeploy.",
        },
        503,
        req
      );
    }

    const store = getAuthStore();
    const signingKey = deriveSigningKey(adminSecret);

    if (action === "login") {
      const password = typeof body.password === "string" ? body.password.trim() : "";
      if (!password) {
        return jsonResponse({ ok: false, error: "Please enter the password." }, 400, req);
      }

      const record = await readPasswordRecord(store);
      if (!record && !initialPassword) {
        return jsonResponse(
          {
            ok: false,
            needsSetup: true,
            error:
              "No password is set yet. Click 'Admin: Set / Forgot Password' below and use your Admin Secret Key.",
          },
          403,
          req
        );
      }

      const currentVersion = record ? record.version : 1;
      const valid = record
        ? verifyScrypt(password, record)
        : safeEqual(password, initialPassword);

      if (!valid) {
        await sleep(failDelayMs);
        return jsonResponse({ ok: false, error: "Incorrect password. Please try again." }, 401, req);
      }

      const token = signToken(currentVersion, signingKey);
      return jsonResponse(
        { ok: true, token, appHtml: buildAppHtml(req, body, env) },
        200,
        req
      );
    }

    if (action === "verify") {
      const token = body?.token;
      const record = await readPasswordRecord(store);
      if (!record && !initialPassword) {
        return jsonResponse({ ok: false }, 401, req);
      }
      const currentVersion = record ? record.version : 1;
      if (!verifyToken(token, currentVersion, signingKey)) {
        return jsonResponse({ ok: false }, 401, req);
      }
      return jsonResponse(
        { ok: true, appHtml: buildAppHtml(req, body, env) },
        200,
        req
      );
    }

    if (action === "reset") {
      const secretKey = typeof body.secretKey === "string" ? body.secretKey.trim() : "";
      const newPassword = typeof body.newPassword === "string" ? body.newPassword.trim() : "";

      if (!secretKey) {
        return jsonResponse({ ok: false, error: "Please enter your Admin Secret Key." }, 400, req);
      }
      if (!safeEqual(secretKey, adminSecret)) {
        await sleep(failDelayMs);
        return jsonResponse({ ok: false, error: "Invalid Admin Secret Key." }, 403, req);
      }
      if (newPassword.length < 4) {
        return jsonResponse(
          { ok: false, error: "New password must be at least 4 characters." },
          400,
          req
        );
      }

      const existing = await readPasswordRecord(store);
      const nextVersion = (existing?.version || 1) + 1;
      const salt = crypto.randomBytes(16).toString("hex");
      const hash = hashPassword(newPassword, salt);

      await store.setJSON(RECORD_KEY, {
        salt,
        hash,
        version: nextVersion,
        updatedAt: new Date().toISOString(),
      });

      return jsonResponse({
        ok: true,
        message: "Password updated! Enter your new password to unlock.",
      }, 200, req);
    }

    return jsonResponse({ ok: false, error: "Unknown action." }, 400, req);
  };
}

export default createAuthHandler();
