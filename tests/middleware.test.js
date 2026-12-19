// Unit tests for the isAdmin middleware, using fake req/res objects.
const { isAdmin } = require('../middleware/auth');

// A fake "res" that records the status code
function mockRes() {
  const res = {};
  res.status = jest.fn(code => { res.statusCode = code; return res; });
  res.json = jest.fn(() => res);
  return res;
}

// A fake "req" for a guest (null), user or admin
function mockReq(user) {
  return { user, isAuthenticated: () => !!user };
}

describe('isAdmin', () => {
  test('guest gets 401', () => {
    const res = mockRes();
    isAdmin(mockReq(null), res, jest.fn());
    expect(res.statusCode).toBe(401);
  });

  test('regular user gets 403', () => {
    const res = mockRes();
    isAdmin(mockReq({ role: 'user' }), res, jest.fn());
    expect(res.statusCode).toBe(403);
  });

  test('admin continues', () => {
    const next = jest.fn();
    isAdmin(mockReq({ role: 'admin' }), mockRes(), next);
    expect(next).toHaveBeenCalled();
  });
});