// Unit tests for the Mongoose models (no database needed).
const Product = require('../models/Product');
const User = require('../models/User');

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

  test('price cannot be negative', async () => {
    const errors = await errorsOf(new Product({ name: 'Lamp', price: -5, category: 'Home' }));
    expect(errors.price.message).toBe('Price cannot be negative');
  });
});

describe('User model', () => {
  test('a new user gets the "user" role by default', () => {
    const u = new User({ name: 'Ana', email: 'ana@example.com', password: 'secret123' });
    expect(u.role).toBe('user');
  });

  test('rejects an invalid email', async () => {
    const errors = await errorsOf(new User({ name: 'Ana', email: 'not-an-email', password: 'secret123' }));
    expect(errors.email.message).toBe('Please enter a valid email');
  });
});