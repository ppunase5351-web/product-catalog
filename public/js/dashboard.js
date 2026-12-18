const app = Vue.createApp({
  data() {
    return {
      checking: true,      // waiting for the navbar to say who is logged in
      user: null,
      inquiries: [],
      error: ''
    };
  },

  methods: {
    // Event from the navbar once /api/auth/me has answered
    async loadDashboard(user) {
      this.user = user;
      this.checking = false;
      if (!user) return;

      try {
        // Only this user's inquiries (the server filters by the session's user)
        this.inquiries = await api('/api/inquiries/mine');
      } catch (err) {
        this.error = 'Could not load your inquiries. Please try again.';
      }
    },

    formatDate(iso) {
      if (!iso) return '';
      return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }
});

registerComponents(app);
app.mount('#app');
