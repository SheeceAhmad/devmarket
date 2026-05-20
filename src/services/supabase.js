import { createClient } from '@supabase/supabase-js'

const supabaseUrl = "https://bndlfcvjargrzpjbtrao.supabase.co"
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJuZGxmY3ZqYXJncnpwamJ0cmFvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0MDAzNTgsImV4cCI6MjA5MDk3NjM1OH0.GNOecfQGoweOVy7x5Wr9XIF-xlXyU3PvnmVm3_XowjQ"

export const supabase = createClient(supabaseUrl, supabaseKey)

// Wrap auth calls that may trigger Web Lock AbortError ("Lock broken by another request with the 'steal' option")
// Retry a few times with backoff when AbortError or lock-related messages appear.
const wrapAuthWithRetry = (origFn) => {
	return async function(...args) {
		const maxAttempts = 4;
		let attempt = 0;
		while (attempt < maxAttempts) {
			try {
				// call original with the correct `this`
				return await origFn.apply(this, args);
			} catch (err) {
				const msg = err && (err.message || '');
				const isAbort = err && (err.name === 'AbortError' || /Lock broken|steal/i.test(msg));
				attempt += 1;
				if (!isAbort || attempt >= maxAttempts) throw err;
				// backoff delay
				await new Promise(res => setTimeout(res, 120 * attempt));
			}
		}
	};
};

if (supabase && supabase.auth) {
	// Preserve originals
	try {
		supabase.auth._original_getUser = supabase.auth.getUser.bind(supabase.auth);
		supabase.auth._original_getSession = supabase.auth.getSession.bind(supabase.auth);

		// Replace with wrapped versions
		supabase.auth.getUser = wrapAuthWithRetry(supabase.auth._original_getUser);
		supabase.auth.getSession = wrapAuthWithRetry(supabase.auth._original_getSession);
	} catch (e) {
		// If binding fails, ignore — keep original methods
		console.warn('Could not wrap supabase auth methods for retry:', e?.message || e);
	}
}