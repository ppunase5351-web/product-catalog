// Sends a request to our API and returns the JSON.
// Throws an error (with the server's message) if the status isn't 2xx.
async function api(url, options = {}) {
  const res = await fetch(url, {
    method: options.method || 'GET',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',              // send the session cookie
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const data = await res.json().catch(() => ({}));   // some responses have no body

  if (!res.ok) {
    const error = new Error(data.error || 'Something went wrong');
    error.status = res.status;
    error.errors = data.errors || [];        // field errors from express-validator
    throw error;
  }
  return data;
}

// Simple email format check used by the forms (the server checks again)
function isValidEmail(email) {
  return /^\S+@\S+\.\S+$/.test(email);
}
