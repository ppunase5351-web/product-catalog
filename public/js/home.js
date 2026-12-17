const app = Vue.createApp({
  data() {
    return {
      products: [],
      categories: [],
      total: 0,
      page: 1,
      pages: 1,
      loading: true,
      error: '',
      selected: null,           // product shown in the modal
      filters: {
        search: '',
        category: '',
        maxPrice: 500,
        inStock: false,
        sort: 'newest'
      }
    };
  },

  // Lifecycle hook: runs once when the page is ready
  async mounted() {
    const params = new URLSearchParams(window.location.search);
    this.filters.search = params.get('search') || '';

    try {
      this.categories = await api('/api/products/categories');
    } catch (err) {
      this.categories = [];
    }
    this.loadProducts();
  },

  methods: {
    // Ask the API for one page of products using the current filters
    async loadProducts() {
      this.loading = true;
      this.error = '';

      const query = new URLSearchParams({ page: this.page, limit: 12, sort: this.filters.sort });
      if (this.filters.search) query.set('search', this.filters.search);
      if (this.filters.category) query.set('category', this.filters.category);
      if (this.filters.maxPrice < 500) query.set('maxPrice', this.filters.maxPrice);
      if (this.filters.inStock) query.set('inStock', 'true');

      try {
        const data = await api('/api/products?' + query.toString());
        this.products = data.products;
        this.total = data.total;
        this.pages = data.pages;
      } catch (err) {
        this.error = 'Could not load products. Please try again.';
      } finally {
        this.loading = false;
      }
    },

    selectCategory(category) {
      this.filters.category = category;
      this.applyFilters();
    },

    applyFilters() {
      this.page = 1;            // new filters start from page 1
      this.loadProducts();
    },

    resetFilters() {
      this.filters.category = '';
      this.filters.maxPrice = 500;
      this.filters.inStock = false;
      this.filters.sort = 'newest';
      this.applyFilters();
    },

    goToPage(n) {
      if (n < 1 || n > this.pages || n === this.page) return;
      this.page = n;
      this.loadProducts();
      document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
    },

    viewProduct(product) {
      this.selected = product;
      // jQuery + Bootstrap 4: open the details modal after Vue updates it
      this.$nextTick(() => $('#productModal').modal('show'));
    }
  }
});

registerComponents(app);
app.mount('#app');
