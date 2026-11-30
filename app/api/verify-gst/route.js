import { NextResponse } from "next/server";

const BASE = process.env.SANDBOX_BASE_URL || "https://test-api.sandbox.co.in";
const API_KEY = process.env.SANDBOX_API_KEY;
const API_SECRET = process.env.SANDBOX_API_SECRET;
const VERSION = process.env.SANDBOX_API_VERSION || "1.0";
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const EXPIRY_BUFFER_MS = 2 * 60 * 1000;
const FALLBACK_TTL_MS = 23 * 60 * 60 * 1000;
let tokenCache = { token: null, expiresAt: 0 };
let tokenPromise = null;

function getJwtExpiryMs(token) {
  try {
    const payload = JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString("utf8"),
    );
    return payload?.exp ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

async function fetchNewToken() {
  const res = await fetch(`${BASE}/authenticate`, {
    method: "POST",
    headers: {
      accept: "application/json",
      "x-api-key": API_KEY,
      "x-api-secret": API_SECRET,
      "x-api-version": VERSION,
    },
  });
  const raw = await res.text();
  if (!res.ok) {
    console.error("[SANDBOX AUTH] failed, status:", res.status);
    return null;
  }
  try {
    const json = JSON.parse(raw);
    const token = json?.data?.access_token || json?.access_token || null;
    if (!token) return null;
    const expiresAt = getJwtExpiryMs(token) || Date.now() + FALLBACK_TTL_MS;
    tokenCache = { token, expiresAt };
    console.log("[SANDBOX AUTH] new token, expires at", new Date(expiresAt).toISOString());
    return token;
  } catch {
    return null;
  }
}

async function getSandboxToken(forceRefresh = false) {
  const timeLeft = tokenCache.expiresAt - Date.now();
  if (!forceRefresh && tokenCache.token && timeLeft > EXPIRY_BUFFER_MS) {
    return tokenCache.token;
  }
  if (!tokenPromise) {
    tokenPromise = fetchNewToken().finally(() => {
      tokenPromise = null;
    });
  }
  return tokenPromise;
}

function callGstin(token, gstin) {
  return fetch(`${BASE}/gsp/public/gstin/${encodeURIComponent(gstin)}`, {
    method: "GET",
    headers: {
      accept: "application/json",
      authorization: token,
      "x-api-key": API_KEY,
      "x-api-version": VERSION,
    },
  });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const gstin = String(body?.gstin || "").trim().toUpperCase();

    if (!GSTIN_REGEX.test(gstin)) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid GST registration number." },
        { status: 422 },
      );
    }
    if (!API_KEY || !API_SECRET) {
      console.error("[VERIFY-GST] Missing Sandbox API credentials.");
      return NextResponse.json(
        { success: false, message: "GST verification is not configured." },
        { status: 500 },
      );
    }

    let token = await getSandboxToken();
    if (!token) {
      return NextResponse.json(
        { success: false, message: "Unable to authenticate with the GST verification service." },
        { status: 502 },
      );
    }

    let verifyResponse = await callGstin(token, gstin);
    if (verifyResponse.status === 401 || verifyResponse.status === 403) {
      token = await getSandboxToken(true);
      if (!token) {
        return NextResponse.json(
          { success: false, message: "Unable to authenticate with the GST verification service." },
          { status: 502 },
        );
      }
      verifyResponse = await callGstin(token, gstin);
    }

    const result = await verifyResponse.json().catch(() => null);
    const data = result?.data;

    if (
      verifyResponse.status === 404 ||
      result?.code === 404 ||
      String(result?.message || data?.message || "").trim().toLowerCase() === "not found"
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Sandbox could not find this GST registration. Check the GSTIN and confirm the configured Sandbox environment and GST verification access.",
        },
        { status: 404 },
      );
    }

    const isMatchingGSTIN = String(data?.gstin || "").trim().toUpperCase() === gstin;
    const isActive = !data?.sts || String(data.sts).trim().toLowerCase() === "active";

    if (
      !verifyResponse.ok ||
      result?.code !== 200 ||
      result?.error_code ||
      !isMatchingGSTIN ||
      !isActive
    ) {
      return NextResponse.json({
        success: false,
        message:
          result?.data?.message ||
          result?.message ||
          (data?.sts && !isActive
            ? `GST registration is ${data.sts}.`
            : "GST verification failed. Please check the number and try again."),
      });
    }

    return NextResponse.json({
      success: true,
      message: "GST registration verified successfully.",
      data: {
        gstin,
        tradeName: data.tradeNam || data.lgnm || "",
        status: data.sts || "",
      },
    });
  } catch (error) {
    console.error("[VERIFY-GST] Request failed:", error);
    return NextResponse.json(
      { success: false, message: "Unable to verify GST registration right now." },
      { status: 500 },
    );
  }
}