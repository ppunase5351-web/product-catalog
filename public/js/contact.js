const app = Vue.createApp({
  data() {
    return {
      products: [],
      user: null,
      form: { name: '', email: '', product: '', message: '' },
      errors: [],
      success: [],
      invalid: {},
      submitting: false
    };
  },

  mounted() {
    // Pre-select the product when coming from an "Inquire" button (?product=id)
    const params = new URLSearchParams(window.location.search);
    this.form.product = params.get('product') || '';

    // jQuery Ajax: load the product list for the dropdown
    $.getJSON('/api/products', { limit: 50, sort: 'name' })
      .done(data => { this.products = data.products; })
      .fail(() => { this.products = []; });
  },

  methods: {
    // Event from the navbar: fill in name and email for logged-in users
    prefillUser(user) {
      this.user = user;
      if (user) {
        this.form.name = this.form.name || user.name;
        this.form.email = this.form.email || user.email;
      }
    },

    validate() {
      const errors = [];
      const invalid = {};
      const f = this.form;

      if (!f.name) { errors.push('Please enter your name'); invalid.name = true; }
      if (!f.email) { errors.push('Please enter an email'); invalid.email = true; }
      else if (!isValidEmail(f.email)) { errors.push('Please enter a valid email'); invalid.email = true; }
      if (f.message.length < 10) { errors.push('Message must be at least 10 characters'); invalid.message = true; }

      this.errors = errors;
      this.invalid = invalid;
      return errors.length === 0;
    },

    async sendInquiry() {
      this.success = [];
      if (!this.validate()) return;

      this.submitting = true;
      try {
        const data = await api('/api/inquiries', { method: 'POST', body: this.form });
        this.success = [this.user ? data.message + ' You can see it under My Inquiries.' : data.message];
        this.form.message = '';
        this.form.product = '';
      } catch (err) {
        if (err.errors.length) {
          // Server-side validation errors: one message per field
          this.errors = err.errors.map(e => e.message);
          this.invalid = Object.fromEntries(err.errors.map(e => [e.field, true]));
        } else {
          this.errors = [err.message];
        }
      } finally {
        this.submitting = false;
      }
    }
  }
});

registerComponents(app);
app.mount('#app');
