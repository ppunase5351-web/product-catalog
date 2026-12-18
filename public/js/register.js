const app = Vue.createApp({
  data() {
    return {
      form: { name: '', email: '', password: '', confirmPassword: '', terms: false },
      errors: [],           // messages shown in the dashed box
      invalid: {},          // which fields get a red border
      submitting: false
    };
  },

  methods: {
    // Client-side validation: quick feedback before calling the server
    validate() {
      const errors = [];
      const invalid = {};
      const f = this.form;

      if (!f.name) { errors.push('Please enter your name'); invalid.name = true; }
      if (!f.email) { errors.push('Please enter your email'); invalid.email = true; }
      else if (!isValidEmail(f.email)) { errors.push('Please enter a valid email'); invalid.email = true; }
      if (f.password.length < 6) { errors.push('Password must be at least 6 characters'); invalid.password = true; }
      if (f.password !== f.confirmPassword) { errors.push('Passwords do not match'); invalid.confirmPassword = true; }
      if (!f.terms) { errors.push('Please agree to the Terms of Use'); invalid.terms = true; }

      this.errors = errors;
      this.invalid = invalid;
      return errors.length === 0;
    },

    async register() {
      if (!this.validate()) return;

      this.submitting = true;
      try {
        await api('/api/auth/signup', {
          method: 'POST',
          body: {
            name: this.form.name,
            email: this.form.email,
            password: this.form.password,
            confirmPassword: this.form.confirmPassword
          }
        });
        window.location.href = '/dashboard';  // logged in automatically after signup
      } catch (err) {
        // Server-side errors (e.g. "Email is already registered")
        this.errors = [err.message];
        if (err.status === 409) this.invalid = { email: true };
      } finally {
        this.submitting = false;
      }
    }
  }
});

registerComponents(app);
app.mount('#app');
