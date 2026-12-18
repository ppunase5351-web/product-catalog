const app = Vue.createApp({
  data() {
    return {
      form: { email: '', password: '', remember: false },
      errors: [],
      info: [],
      invalid: {},
      submitting: false
    };
  },

  methods: {
    validate() {
      const errors = [];
      const invalid = {};

      if (!this.form.email) { errors.push('Please enter your email'); invalid.email = true; }
      else if (!isValidEmail(this.form.email)) { errors.push('Please enter a valid email'); invalid.email = true; }
      if (!this.form.password) { errors.push('Please enter your password'); invalid.password = true; }

      this.errors = errors;
      this.invalid = invalid;
      return errors.length === 0;
    },

    async login() {
      this.info = [];
      if (!this.validate()) return;

      this.submitting = true;
      try {
        const data = await api('/api/auth/login', { method: 'POST', body: this.form });
        // Admins go to the admin page, users to their dashboard
        window.location.href = data.user.role === 'admin' ? '/admin' : '/dashboard';
      } catch (err) {
        this.errors = [err.message];          // "Invalid email or password"
        this.invalid = { email: true, password: true };
      } finally {
        this.submitting = false;
      }
    },

    forgotPassword() {
      this.errors = [];
      this.info = ['Password reset is coming soon. Please contact support@productcatalog.com.'];
    }
  }
});

registerComponents(app);
app.mount('#app');
