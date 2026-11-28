<template>
  <header class="app-header mb-4 mb-lg-5">
    <div class="container header-content">
      <div class="header-brand">
        <span class="archive-mark" aria-hidden="true"></span>
        <span>Расшифровка казачьих грамот</span>
      </div>

      <nav class="header-nav" aria-label="Основная навигация">
        <router-link to="/upload" class="header-link">Загрузка</router-link>
        <router-link
          :to="{ name: 'AllCertificates', query: $route.name === 'CertificateInfo' ? $route.query : {} }"
          class="header-link"
          :class="{ 'section-active': $route.name === 'CertificateInfo' }"
        >
          Галерея
        </router-link>
        <router-link v-if="isAdmin" to="/admin" class="header-link">
          Панель администратора
        </router-link>

        <div v-if="username" class="user-info">
          <span class="user-label">{{ institution || 'Пользователь' }}</span>
          <span class="user-name">{{ username }}</span>
        </div>

        <button type="button" class="header-link logout-button" @click="handleLogout">
          Выйти
        </button>
      </nav>
    </div>
  </header>
</template>

<script>
import api from '@/api/axios';
import { clearAuthSession, clearUserCache, fetchCurrentUser, getCachedUser } from '@/api/auth';

export function clearUsernameCache() {
  clearUserCache();
}

export default {
  name: 'HeaderForPage',
  props: {
    beforeLogout: { type: Function, default: null }
  },
  data() {
    const cached = getCachedUser();
    return {
      username: cached?.username || '',
      role: cached?.role || '',
      institution: cached?.institution || '',
      request: null
    };
  },
  computed: {
    isAdmin() {
      return this.role === 'ADMIN';
    }
  },
  methods: {
    applyUser(user) {
      if (!user) return;
      this.username = user.username || '';
      this.role = user.role || '';
      this.institution = user.institution || '';
    },
    async loadCurrentUser() {
      const cached = getCachedUser();
      if (cached?.username && cached?.role) {
        this.applyUser(cached);
        return;
      }

      this.request = new AbortController();
      const { signal } = this.request;

      try {
        const user = await fetchCurrentUser({ signal });
        if (!signal.aborted && user) {
          this.applyUser(user);
        }
      } catch (error) {
        if (!signal.aborted) {
          console.error('Failed to fetch current user:', error);
        }
      }
    },
    async handleLogout() {
      if (this.beforeLogout && !this.beforeLogout()) return;

      try {
        await api.post('/logout');
      } catch (error) {
        console.error('Не удалось выполнить выход на сервере:', error);
      } finally {
        clearAuthSession();
        this.$router.push('/');
      }
    }
  },
  mounted() {
    this.loadCurrentUser();
  },
  beforeUnmount() {
    this.request?.abort();
  }
}
</script>


<style scoped>
.app-header {
  background: var(--archive-deep);
  color: #fff8e9;
  padding: 0.9rem 0;
}

.header-content {
  align-items: center;
  display: flex;
  gap: 1rem;
  justify-content: space-between;
}

.header-brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-family: var(--archive-heading);
  font-size: clamp(1.06rem, 2vw, 1.4rem);
  font-weight: 700;
  line-height: 1.15;
}

.header-brand .archive-mark {
  color: #ebd9ae;
}

.header-nav {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  justify-content: flex-end;
}

.header-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.4rem;
  padding: 0.4rem 0.75rem;
  border: 1px solid transparent;
  border-radius: 0.55rem;
  background: transparent;
  color: inherit;
  font-weight: 600;
  text-decoration: none;
}

.header-link:hover,
.header-link.router-link-active,
.header-link.section-active {
  background: #ffffff1a;
  color: #fff8e9;
}

.header-link:focus-visible {
  outline-color: #ebd9ae;
}

.user-info {
  align-items: center;
  border-left: 1px solid #ffffff35;
  display: flex;
  gap: 0.45rem;
  margin-inline-start: 0.35rem;
  padding: 0.28rem 0.65rem;
  overflow-wrap: anywhere;
}

.user-label {
  color: #cbd8ce;
  font-size: 13px;
}

.user-name {
  font-weight: 700;
}

.logout-button {
  border-color: #ffffff55;
}

@media (max-width: 768px) {
  .header-content {
    align-items: stretch;
    flex-direction: column;
  }

  .header-nav {
    justify-content: flex-start;
  }
}

</style>
