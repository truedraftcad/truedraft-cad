export interface SignedInUser {
	id: string;
	email: string;
}

export const CHECKOUT_BIND_COOKIE = 'td_checkout_bind';
export const CHECKOUT_CLAIM_COOKIE = 'td_checkout_claim';

export function getSignedInUser(request: Request): SignedInUser | null {
	const raw = request.headers.get('x-auth-user');
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw) as { id?: unknown; email?: unknown };
		if (typeof parsed.id !== 'string' || typeof parsed.email !== 'string') return null;
		const id = parsed.id.trim();
		const email = parsed.email.trim().toLowerCase();
		if (!id || !email) return null;
		return { id, email };
	} catch {
		return null;
	}
}

export function getLicenseKeyFromRequest(request: Request): string | null {
	const fromHeader = request.headers.get('x-license-key')?.trim();
	if (fromHeader) return fromHeader.toUpperCase();
	return null;
}

export async function sha256Hex(value: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateOpaqueToken(byteLength = 32): string {
	const bytes = new Uint8Array(byteLength);
	crypto.getRandomValues(bytes);
	let binary = '';
	for (let i = 0; i < bytes.length; i++) {
		binary += String.fromCharCode(bytes[i]);
	}
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
	if (a.length !== b.length || a.length === 0) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) {
		diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
	}
	return diff === 0;
}

export function readCookie(request: Request, name: string): string | null {
	const cookieHeader = request.headers.get('cookie');
	if (!cookieHeader) return null;
	const parts = cookieHeader.split(';');
	for (const part of parts) {
		const eqIdx = part.indexOf('=');
		if (eqIdx === -1) continue;
		const key = part.slice(0, eqIdx).trim();
		if (key !== name) continue;
		const rawVal = part.slice(eqIdx + 1).trim();
		if (!rawVal) return null;
		try {
			return decodeURIComponent(rawVal);
		} catch {
			return rawVal;
		}
	}
	return null;
}

export function serializeHttpOnlyCookie(
	name: string,
	value: string,
	options: { maxAge: number; secure: boolean; path?: string; sameSite?: 'Lax' | 'Strict' }
): string {
	const parts = [
		`${name}=${encodeURIComponent(value)}`,
		`Path=${options.path ?? '/'}`,
		`Max-Age=${Math.max(0, Math.floor(options.maxAge))}`,
		'HttpOnly',
		`SameSite=${options.sameSite ?? 'Lax'}`
	];
	if (options.secure) {
		parts.push('Secure');
	}
	return parts.join('; ');
}

export function getClientIp(request: Request): string {
	const cfIp = request.headers.get('cf-connecting-ip')?.trim();
	if (cfIp) return cfIp.toLowerCase();
	const xff = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
	if (xff) return xff.toLowerCase();
	return 'unknown';
}

// Pure per-IP hash (excludes spoofable User-Agent so rotating UA cannot bypass rate/quota limits)
export async function getIpHash(request: Request): Promise<string> {
	return sha256Hex(`ip:${getClientIp(request)}`);
}

export async function getClientHash(request: Request): Promise<string> {
	return getIpHash(request);
}
