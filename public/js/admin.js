const emptyForm = () => ({
  name: '', category: '', price: '', stock: 0, imageUrl: '', description: ''
});

const app = Vue.createApp({
  data() {
    return {
      checking: true,        // waiting for the navbar to say who is logged in
      isAdmin: false,
      tab: 'products',
      products: [],
      categories: [],
      total: 0,
      page: 1,
      pages: 1,
      inquiries: [],
      showForm: false,
      editingId: null,       // null = adding a new product
      form: emptyForm(),
      formErrors: [],
      notice: [],
      saving: false,
      uploading: false
    };
  },

  methods: {
    // Event from the navbar once /api/auth/me has answered
    checkAdmin(user) {
      this.isAdmin = !!(user && user.role === 'admin');
      this.checking = false;
      if (this.isAdmin) {
        this.loadProducts(1);
        this.loadCategories();
        this.loadInquiries();
      }
    },

    async loadProducts(page) {
      this.page = page;
      const data = await api(`/api/products?page=${page}&limit=10&sort=name`);
      this.products = data.products;
      this.total = data.total;
      this.pages = data.pages;
    },

    async loadCategories() {
      this.categories = await api('/api/products/categories');
    },

    async loadInquiries() {
      this.inquiries = await api('/api/inquiries');
    },

    openInquiries() {
      this.tab = 'inquiries';
      this.loadInquiries();
    },

    newProduct() {
      this.editingId = null;
      this.form = emptyForm();
      this.formErrors = [];
      this.showForm = true;
    },

    editProduct(p) {
      this.editingId = p._id;
      this.form = {
        name: p.name, category: p.category, price: p.price, stock: p.stock,
        imageUrl: p.imageUrl, description: p.description || ''
      };
      this.formErrors = [];
      this.showForm = true;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    // Upload the chosen file right away and keep the URL the server returns
    async uploadImage(event) {
      const file = event.target.files[0];
      if (!file) return;

      this.formErrors = [];
      if (file.size > 2 * 1024 * 1024) {
        this.formErrors = ['Image must be 2 MB or smaller'];
        event.target.value = '';
        return;
      }

      const formData = new FormData();          // file uploads use FormData, not JSON
      formData.append('image', file);

      this.uploading = true;
      try {
        const res = await fetch('/api/images', {
          method: 'POST',
          body: formData,
          credentials: 'same-origin'            // send the admin's session cookie
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Upload failed');
        this.form.imageUrl = data.url;          // e.g. /api/images/6763a1f2...
      } catch (err) {
        this.formErrors = [err.message];
        event.target.value = '';
      } finally {
        this.uploading = false;
      }
    },

    closeForm() {
      this.showForm = false;
      this.formErrors = [];
    },

    validate() {
      const errors = [];
      if (!this.form.name) errors.push('Name is required');
      if (!this.form.category) errors.push('Category is required');
      if (this.form.price === '' || Number(this.form.price) < 0) errors.push('Price must be 0 or more');
      if (Number(this.form.stock) < 0 || !Number.isInteger(Number(this.form.stock))) {
        errors.push('Stock must be a whole number, 0 or more');
      }
      this.formErrors = errors;
      return errors.length === 0;
    },

    async saveProduct() {
      if (this.uploading) return;               // wait for the image upload to finish
      if (!this.validate()) return;

      const body = { ...this.form, price: Number(this.form.price), stock: Number(this.form.stock) };
      if (!body.imageUrl) delete body.imageUrl;       // use the default placeholder

      this.saving = true;
      try {
        if (this.editingId) {
          await api('/api/products/' + this.editingId, { method: 'PUT', body });
          this.showNotice(`"${body.name}" updated`);
        } else {
          await api('/api/products', { method: 'POST', body });
          this.showNotice(`"${body.name}" added`);
        }
        this.showForm = false;
        this.loadProducts(this.editingId ? this.page : 1);
        this.loadCategories();
      } catch (err) {
        this.formErrors = [err.message];              // server-side validation message
      } finally {
        this.saving = false;
      }
    },

    async deleteProduct(p) {
      if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
      try {
        await api('/api/products/' + p._id, { method: 'DELETE' });
        this.showNotice(`"${p.name}" deleted`);
        const lastOnPage = this.products.length === 1 && this.page > 1;
        this.loadProducts(lastOnPage ? this.page - 1 : this.page);
        this.loadCategories();
      } catch (err) {
        alert(err.message);
      }
    },

    async deleteInquiry(i) {
      if (!confirm(`Delete the inquiry from ${i.name}?`)) return;
      try {
        await api('/api/inquiries/' + i._id, { method: 'DELETE' });
        this.showNotice('Inquiry deleted');
        this.loadInquiries();
      } catch (err) {
        alert(err.message);
      }
    },

    showNotice(text) {
      this.notice = [text];
      setTimeout(() => { this.notice = []; }, 3000);
    },

    formatDate(iso) {
      return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }
});

registerComponents(app);
app.mount('#app');
