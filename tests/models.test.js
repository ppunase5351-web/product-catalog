// Unit tests for the Mongoose models.
// These only run the schema validation, so they work WITHOUT a database.
const bcrypt = require('bcryptjs');
const Product = require('../models/Product');
const User = require('../models/User');
const Inquiry = require('../models/Inquiry');

// Run the schema rules and return the errors (or null if valid)
async function errorsOf(doc) {
  try {
    await doc.validate();
    return null;
  } catch (err) {
    return err.errors;
  }
}

describe('Product model', () => {
  test('a valid product has no errors', async () => {
    const p = new Product({ name: 'Mouse', price: 10, category: 'Electronics', stock: 5 });
    expect(await errorsOf(p)).toBeNull();
  });

  test('name, price and category are required', async () => {
    const errors = await errorsOf(new Product({}));
    expect(errors.name.message).toBe('Product name is required');
    expect(errors.price.message).toBe('Price is required');
    expect(errors.category.message).toBe('Category is required');
  });

  test('price cannot be negative', async () => {
    const errors = await errorsOf(new Product({ name: 'Lamp', price: -5, category: 'Home' }));
    expect(errors.price.message).toBe('Price cannot be negative');
  });

  test('stock cannot be negative', async () => {
    const errors = await errorsOf(new Product({ name: 'Lamp', price: 5, category: 'Home', stock: -1 }));
    expect(errors.stock.message).toBe('Stock cannot be negative');
  });

  test('defaults: stock 0 and the placeholder image', () => {
    const p = new Product({ name: 'Lamp', price: 5, category: 'Home' });
    expect(p.stock).toBe(0);
    expect(p.imageUrl).toBe('/images/placeholder.png');
  });

  test('inStock virtual depends on stock', () => {
    expect(new Product({ stock: 3 }).inStock).toBe(true);
    expect(new Product({ stock: 0 }).inStock).toBe(false);
  });
});

describe('User model', () => {
  test('a new user gets the "user" role by default', async () => {
    const u = new User({ name: 'Ana', email: 'ana@example.com', password: 'secret123' });
    expect(u.role).toBe('user');
    expect(await errorsOf(u)).toBeNull();
  });

  test('email is stored in lowercase', () => {
    const u = new User({ name: 'Ana', email: 'Ana@Example.COM', password: 'secret123' });
    expect(u.email).toBe('ana@example.com');
  });

  test('rejects an invalid email and a short password', async () => {
    const errors = await errorsOf(new User({ name: 'Ana', email: 'not-an-email', password: '123' }));
    expect(errors.email.message).toBe('Please enter a valid email');
    expect(errors.password.message).toBe('Password must be at least 6 characters');
  });

  test('role can only be "user" or "admin"', async () => {
    const errors = await errorsOf(new User({ name: 'Ana', email: 'ana@example.com', password: 'secret123', role: 'boss' }));
    expect(errors.role).toBeDefined();
  });

  test('comparePassword matches the right password only', async () => {
    const u = new User({ name: 'Ana', email: 'ana@example.com' });
    u.password = await bcrypt.hash('secret123', 10);
    await expect(u.comparePassword('secret123')).resolves.toBe(true);
    await expect(u.comparePassword('wrong')).resolves.toBe(false);
  });

  test('password is never included in JSON', () => {
    const u = new User({ name: 'Ana', email: 'ana@example.com', password: 'secret123' });
    expect(u.toJSON().password).toBeUndefined();
  });
});

describe('Inquiry model', () => {
  test('product is optional', async () => {
    const i = new Inquiry({ name: 'Sam', email: 'sam@example.com', message: 'What are your hours?' });
    expect(await errorsOf(i)).toBeNull();
  });

  test('message must be at least 10 characters', async () => {
    const errors = await errorsOf(new Inquiry({ name: 'Sam', email: 'sam@example.com', message: 'Hi' }));
    expect(errors.message).toBeDefined();
  });
});
