import { NextResponse } from 'next/server';

const BASE = process.env.SANDBOX_BASE_URL || 'https://test-api.sandbox.co.in';
const API_KEY = process.env.SANDBOX_API_KEY;
const API_SECRET = process.env.SANDBOX_API_SECRET;
const VERSION = process.env.SANDBOX_API_VERSION || '1.0';
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const DOB_REGEX = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/([0-9]{4})$/;


const EXPIRY_BUFFER_MS = 2 * 60 * 1000;
const FALLBACK_TTL_MS = 23 * 60 * 60 * 1000;
let tokenCache = { token: null, expiresAt: 0 };
let tokenPromise = null;

function getJwtExpiryMs(token) {
    try {
        const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
        return payload?.exp ? payload.exp * 1000 : null;
    } catch {
        return null;
    }
}

async function fetchNewToken() {
    const res = await fetch(`${BASE}/authenticate`, {
        method: 'POST',
        headers: {
            accept: 'application/json',
            'x-api-key': API_KEY,
            'x-api-secret': API_SECRET,
            'x-api-version': VERSION,
        },
    });
    const raw = await res.text();
    if (!res.ok) {
        console.error('[SANDBOX AUTH] failed, status:', res.status);
        return null;
    }
    try {
        const json = JSON.parse(raw);
        const token = json?.data?.access_token || json?.access_token || null;
        if (!token) return null;
        const expiresAt = getJwtExpiryMs(token) || Date.now() + FALLBACK_TTL_MS;
        tokenCache = { token, expiresAt };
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
        tokenPromise = fetchNewToken().finally(() => { tokenPromise = null; });
    }
    return tokenPromise;
}

async function callVerify(token, payload) {
    return fetch(`${BASE}/kyc/pan/verify`, {
        method: 'POST',
        headers: {
            accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: token,
            'x-api-key': API_KEY,
            'x-api-version': VERSION,
        },
        body: JSON.stringify(payload),
    });
}

export async function POST(request) {
    try {
        const { pan, name, dob, isOrganization = false } = await request.json();
        const trimmedPan = (pan || '').trim().toUpperCase();
        if (!PAN_REGEX.test(trimmedPan)) {
            return NextResponse.json({ success: false, message: 'Invalid PAN format. Expected: ABCDE1234F' }, { status: 422 });
        }
        if (!name || name.trim().length < 2) {
            return NextResponse.json({ success: false, message: 'Name is required for PAN verification.' }, { status: 422 });
        }
        if (!DOB_REGEX.test(dob || '')) {
            return NextResponse.json({ success: false, message: 'Date of Registration must be DD/MM/YYYY.' }, { status: 422 });
        }
        if (!API_KEY || !API_SECRET) {
            console.error('[VERIFY-PAN] Missing SANDBOX_API_KEY / SANDBOX_API_SECRET');
            return NextResponse.json({ success: false, message: 'Server not configured.' }, { status: 500 });
        }
        let token = await getSandboxToken();
        if (!token) {
            return NextResponse.json({ success: false, message: 'Unable to authenticate with verification service.' }, { status: 502 });
        }
        const payload = {
            '@entity': 'in.co.sandbox.kyc.pan_verification.request',
            pan: trimmedPan,
            name_as_per_pan: name.trim(),
            date_of_birth: dob,
            consent: 'Y',
            reason: 'For onboarding NGO customers on the platform',
        };
        let verifyRes = await callVerify(token, payload);
        if (verifyRes.status === 401 || verifyRes.status === 403) {
            token = await getSandboxToken(true);
            if (!token) {
                return NextResponse.json({ success: false, message: 'Unable to authenticate with verification service.' }, { status: 502 });
            }
            verifyRes = await callVerify(token, payload);
        }
        const raw = await verifyRes.text();
        let json = null;
        try { json = JSON.parse(raw); } catch { }
        if (!verifyRes.ok || !json) {
            return NextResponse.json(
                { success: false, message: 'PAN verification failed. Please try again.' },
                { status: 200 }
            );
        }
        const d = json.data || {};
        let message = '';
        if (d.status !== 'valid') message = d.remarks || 'PAN is not valid.';
        else if (d.name_as_per_pan_match !== true) message = 'Name does not match PAN records.';
        else if (
            isOrganization &&
            (!d.category || String(d.category).toLowerCase() === 'individual')
        ) message = 'PAN is not registered to an organization.';
        else if (!isOrganization && d.date_of_birth_match !== true) message = 'Date of Registration does not match PAN records.';
        return NextResponse.json({
            success: message === '',
            message: message || 'PAN verified successfully.',
            data: { fullName: name.trim(), category: d.category, aadhaarSeeding: d.aadhaar_seeding_status },
        });
    } catch (error) {
        console.error('[VERIFY-PAN] exception:', error);
        return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
    }
}