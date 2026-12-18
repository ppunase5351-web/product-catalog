// API tests with Supertest. These need MongoDB running locally.
// They use a SEPARATE test database, which is emptied before the tests
// and deleted after, so your real data is never touched.
process.env.MONGO_URI = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/productCatalog_test';
process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'test-secret';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');

const admin = { name: 'Admin', email: 'admin@test.com', password: 'admin123' };
const user = { name: 'User', email: 'user@test.com', password: 'user1234' };

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  await User.create({ ...admin, role: 'admin' });
  await User.create(user);
  await Product.insertMany([
    { name: 'Wireless Mouse', price: 25, category: 'Electronics', stock: 10 },
    { name: 'Desk Lamp', price: 40, category: 'Home', stock: 0 },
    { name: 'Yoga Mat', price: 20, category: 'Sports', stock: 5 }
  ]);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await app.locals.sessionStore.close();
});

// Log in and return an agent that keeps the session cookie
async function loginAs(account) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email: account.email, password: account.password }).expect(200);
  return agent;
}

describe('Products API', () => {
  test('GET /api/products returns products with page info', async () => {
    const res = await request(app).get('/api/products').expect(200);
    expect(res.body.total).toBe(3);
    expect(res.body.products).toHaveLength(3);
  });

  test('search is case-insensitive', async () => {
    const res = await request(app).get('/api/products?search=MOUSE').expect(200);
    expect(res.body.products.map(p => p.name)).toEqual(['Wireless Mouse']);
  });

  test('filters by category, price and stock', async () => {
    let res = await request(app).get('/api/products?category=Home').expect(200);
    expect(res.body.total).toBe(1);

    res = await request(app).get('/api/products?maxPrice=25').expect(200);
    expect(res.body.products.every(p => p.price <= 25)).toBe(true);

    res = await request(app).get('/api/products?inStock=true').expect(200);
    expect(res.body.products.every(p => p.stock > 0)).toBe(true);
  });

  test('pagination returns the requested page size', async () => {
    const res = await request(app).get('/api/products?page=1&limit=2').expect(200);
    expect(res.body.products).toHaveLength(2);
    expect(res.body.pages).toBe(2);
  });

  test('special characters in search do not crash the server', async () => {
    await request(app).get('/api/products?search=(').expect(200);
  });

  test('GET /api/products/categories returns unique categories', async () => {
    const res = await request(app).get('/api/products/categories').expect(200);
    expect(res.body).toEqual(['Electronics', 'Home', 'Sports']);
  });
});

describe('Authentication', () => {
  test('signup creates a regular user even if "admin" is sent', async () => {
    const res = await request(app).post('/api/auth/signup')
      .send({ name: 'New', email: 'new@test.com', password: 'secret123', confirmPassword: 'secret123', role: 'admin' })
      .expect(201);
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.password).toBeUndefined();
  });

  test('signup rejects mismatched passwords and duplicate emails', async () => {
    await request(app).post('/api/auth/signup')
      .send({ name: 'X', email: 'x@test.com', password: 'secret123', confirmPassword: 'other123' })
      .expect(400);
    await request(app).post('/api/auth/signup')
      .send({ name: 'X', email: user.email, password: 'secret123', confirmPassword: 'secret123' })
      .expect(409);
  });

  test('passwords are stored hashed', async () => {
    const saved = await User.findOne({ email: user.email }).select('+password');
    expect(saved.password).not.toBe(user.password);
    expect(saved.password.startsWith('$2')).toBe(true);
  });

  test('wrong password gets 401', async () => {
    await request(app).post('/api/auth/login')
      .send({ email: user.email, password: 'wrong-password' })
      .expect(401);
  });

  test('login sets a session cookie, logout removes the session', async () => {
    const agent = await loginAs(user);
    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.user.email).toBe(user.email);

    await agent.post('/api/auth/logout').expect(200);
    await agent.get('/api/auth/me').expect(401);
  });
});

describe('Authorization', () => {
  const newProduct = { name: 'Test Product', price: 15, category: 'Test', stock: 2 };

  test('guest cannot create a product (401)', async () => {
    await request(app).post('/api/products').send(newProduct).expect(401);
  });

  test('regular user cannot create a product (403)', async () => {
    const agent = await loginAs(user);
    await agent.post('/api/products').send(newProduct).expect(403);
  });

  test('admin can create, update and delete a product', async () => {
    const agent = await loginAs(admin);

    const created = await agent.post('/api/products').send(newProduct).expect(201);
    const id = created.body._id;

    const updated = await agent.put('/api/products/' + id).send({ stock: 0 }).expect(200);
    expect(updated.body.inStock).toBe(false);

    await agent.put('/api/products/' + id).send({ price: -1 }).expect(400);   // validation on update
    await agent.delete('/api/products/' + id).expect(200);
    await agent.get('/api/products/' + id).expect(404);
  });
});

describe('Inquiries', () => {
  test('valid inquiry is saved (product optional)', async () => {
    await request(app).post('/api/inquiries')
      .send({ name: 'Sam', email: 'sam@test.com', message: 'What are your weekend hours?' })
      .expect(201);
  });

  test('invalid inquiry returns one error per field', async () => {
    const res = await request(app).post('/api/inquiries')
      .send({ name: '', email: 'bad', message: 'Hi' })
      .expect(400);
    const fields = res.body.errors.map(e => e.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'message']));
  });

  test('a user sees only their own inquiries in /mine', async () => {
    await request(app).get('/api/inquiries/mine').expect(401);   // guest

    const agent = await loginAs(user);
    await agent.post('/api/inquiries')
      .send({ name: 'User', email: user.email, message: 'Do you ship to Canada?' })
      .expect(201);

    const res = await agent.get('/api/inquiries/mine').expect(200);
    expect(res.body).toHaveLength(1);                     // not the guest's inquiry
    expect(res.body[0].message).toBe('Do you ship to Canada?');
  });

  test('only admins can list inquiries', async () => {
    await request(app).get('/api/inquiries').expect(401);
    const agent = await loginAs(admin);
    const res = await agent.get('/api/inquiries').expect(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
});
