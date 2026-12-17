// Unit tests for the authorization middleware, using fake req/res objects.
const { isAuthenticated, isAdmin } = require('../middleware/auth');

// A fake "res" that records the status and JSON sent
function mockRes() {
  const res = {};
  res.status = jest.fn(code => { res.statusCode = code; return res; });
  res.json = jest.fn(body => { res.body = body; return res; });
  return res;
}

// A fake "req" for a guest, user or admin
function mockReq(user) {
  return { user, isAuthenticated: () => !!user };
}

describe('isAuthenticated', () => {
  test('guest gets 401', () => {
    const res = mockRes();
    const next = jest.fn();
    isAuthenticated(mockReq(null), res, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('logged-in user continues', () => {
    const next = jest.fn();
    isAuthenticated(mockReq({ role: 'user' }), mockRes(), next);
    expect(next).toHaveBeenCalled();
  });
});

describe('isAdmin', () => {
  test('guest gets 401 (not logged in)', () => {
    const res = mockRes();
    const next = jest.fn();
    isAdmin(mockReq(null), res, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('regular user gets 403 (logged in, not allowed)', () => {
    const res = mockRes();
    const next = jest.fn();
    isAdmin(mockReq({ role: 'user' }), res, next);
    expect(res.statusCode).toBe(403);
    expect(res.body.error).toBe('Admins only');
    expect(next).not.toHaveBeenCalled();
  });

  test('admin continues', () => {
    const next = jest.fn();
    isAdmin(mockReq({ role: 'admin' }), mockRes(), next);
    expect(next).toHaveBeenCalled();
  });
});
