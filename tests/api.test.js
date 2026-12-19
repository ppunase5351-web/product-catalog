// API tests with Supertest. MongoDB must be running.
// Uses a separate test database that is deleted afterwards.
process.env.MONGO_URI = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/productCatalog_test';
process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'test-secret';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');

const admin = { name: 'Admin', email: 'admin@test.com', password: 'admin123' };

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  await User.create({ ...admin, role: 'admin' });
  await Product.create({ name: 'Wireless Mouse', price: 25, category: 'Electronics', stock: 10 });
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (app.locals.sessionStore) await app.locals.sessionStore.close();
});

// A tiny 1×1 PNG image for the upload tests
const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
);

describe('API', () => {
  test('GET /api/products returns the products', async () => {
    const res = await request(app).get('/api/products').expect(200);
    expect(res.body.total).toBe(1);
  });

  test('guest cannot create a product (401)', async () => {
    await request(app).post('/api/products')
      .send({ name: 'Lamp', price: 15, category: 'Home' })
      .expect(401);
  });

  test('guest inquiries appear on the dashboard after signing up with the same email', async () => {
    await request(app).post('/api/inquiries')
      .send({ name: 'Mia', email: 'mia@test.com', message: 'Sent before I had an account' })
      .expect(201);

    const agent = request.agent(app);   // signup logs the new user in
    await agent.post('/api/auth/signup')
      .send({ name: 'Mia', email: 'mia@test.com', password: 'secret123', confirmPassword: 'secret123' })
      .expect(201);

    const res = await agent.get('/api/inquiries/mine').expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].message).toBe('Sent before I had an account');
  });

  test('guest cannot upload an image (401)', async () => {
    await request(app).post('/api/images')
      .attach('image', tinyPng, { filename: 'tiny.png', contentType: 'image/png' })
      .expect(401);
  });

  test('admin uploads an image to MongoDB and it can be viewed', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/login')
      .send({ email: admin.email, password: admin.password })
      .expect(200);

    const upload = await agent.post('/api/images')
      .attach('image', tinyPng, { filename: 'tiny.png', contentType: 'image/png' })
      .expect(201);
    expect(upload.body.url).toMatch(/^\/api\/images\/[a-f0-9]{24}$/);

    const image = await request(app).get(upload.body.url).expect(200);
    expect(image.headers['content-type']).toBe('image/png');
  });

  test('admin can log in and create a product', async () => {
    const agent = request.agent(app);   // keeps the session cookie
    await agent.post('/api/auth/login')
      .send({ email: admin.email, password: admin.password })
      .expect(200);
    await agent.post('/api/products')
      .send({ name: 'Lamp', price: 15, category: 'Home' })
      .expect(201);
  });
});
