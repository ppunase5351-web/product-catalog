// ===== Navbar =====
const AppNavbar = {
  props: {
    active: { type: String, default: '' }   // which link to highlight
  },
  emits: ['user-loaded'],
  data() {
    return { user: null, searchText: '' };
  },
  async mounted() {
    // Lifecycle hook: runs once the navbar is on the page
    const params = new URLSearchParams(window.location.search);
    this.searchText = params.get('search') || '';

    try {
      const data = await api('/api/auth/me');
      this.user = data.user;
    } catch (err) {
      this.user = null;                       // 401 = not logged in
    }
    this.$emit('user-loaded', this.user);     // tell the page who is logged in
  },
  methods: {
    search() {
      const q = this.searchText.trim();
      window.location.href = q ? '/?search=' + encodeURIComponent(q) : '/';
    },
    async logout() {
      await api('/api/auth/logout', { method: 'POST' });
      window.location.href = '/';
    }
  },
  template: `
    <nav class="navbar navbar-expand-lg navbar-light site-navbar">
      <div class="container">
        <a class="navbar-brand" href="/">Product Catalog</a>

        <button class="navbar-toggler" type="button" data-toggle="collapse"
                data-target="#mainNav" aria-controls="mainNav"
                aria-expanded="false" aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" id="mainNav">
          <ul class="navbar-nav mr-auto">
            <li class="nav-item"><a class="nav-link" :class="{ active: active === 'home' }" href="/">Home</a></li>
            <li class="nav-item"><a class="nav-link" href="/#catalog">Products</a></li>
            <li class="nav-item"><a class="nav-link" href="/#categories">Categories</a></li>
            <li class="nav-item"><a class="nav-link" :class="{ active: active === 'contact' }" href="/contact">Contact</a></li>
            <li class="nav-item" v-if="user && user.role === 'admin'">
              <a class="nav-link" :class="{ active: active === 'admin' }" href="/admin">Admin</a>
            </li>
          </ul>

          <form class="form-inline search-form mr-lg-3" @submit.prevent="search">
            <input class="form-control mr-2" type="search" placeholder="Search products..."
                   aria-label="Search products" v-model="searchText">
            <button class="btn btn-outline-secondary" type="submit">Search</button>
          </form>

          <div v-if="user" class="d-flex align-items-center">
            <span class="mr-3">Hi, {{ user.name }}</span>
            <button class="btn btn-outline-secondary btn-sm" @click="logout">Logout</button>
          </div>
          <div v-else class="d-flex align-items-center">
            <a class="nav-link" :class="{ 'font-weight-bold': active === 'login' }" href="/login">Login</a>
            <a class="btn btn-primary btn-sm" href="/register">Register</a>
          </div>
        </div>
      </div>
    </nav>
  `
};

// ===== Breadcrumb (Home > Page) =====
const AppBreadcrumb = {
  props: {
    page: { type: String, default: '' }
  },
  template: `
    <nav aria-label="breadcrumb">
      <ol class="breadcrumb">
        <li class="breadcrumb-item" :class="{ active: !page }">
          <a v-if="page" href="/">Home</a><span v-else>Home</span>
        </li>
        <li v-if="page" class="breadcrumb-item active" aria-current="page">{{ page }}</li>
      </ol>
    </nav>
  `
};

// ===== Validation / message box (the dashed box in the wireframes) =====
const MessageBox = {
  props: {
    type: { type: String, default: 'error' },     // 'error' or 'success'
    messages: { type: Array, default: () => [] }
  },
  template: `
    <div v-if="messages.length" class="message-box" :class="type" role="alert">
      <span v-if="messages.length === 1">{{ messages[0] }}</span>
      <ul v-else>
        <li v-for="m in messages" :key="m">{{ m }}</li>
      </ul>
    </div>
  `
};

// ===== Footer =====
const AppFooter = {
  data() {
    return { year: new Date().getFullYear() };
  },
  template: `
    <footer class="site-footer py-3 mt-4">
      <div class="container d-flex flex-column flex-md-row justify-content-between align-items-md-center">
        <div>
          <div>
            <a href="#">About</a> | <a href="#">FAQ</a> |
            <a href="#">Privacy Policy</a> | <a href="#">Terms of Use</a>
          </div>
          <div>Contact: support@productcatalog.com | (555) 123-4567</div>
          <div>&copy; {{ year }} Product Catalog Management System</div>
        </div>
        <div class="mt-3 mt-md-0">
          <small class="d-block mb-1">Share</small>
          <a class="share-btn" href="#" aria-label="Share on Facebook">f</a>
          <a class="share-btn" href="#" aria-label="Share on Twitter">t</a>
          <a class="share-btn" href="#" aria-label="Share on LinkedIn">in</a>
        </div>
      </div>
    </footer>
  `
};

// Register the shared components on a page's Vue app
function registerComponents(app) {
  app.component('app-navbar', AppNavbar);
  app.component('app-breadcrumb', AppBreadcrumb);
  app.component('message-box', MessageBox);
  app.component('app-footer', AppFooter);
}
