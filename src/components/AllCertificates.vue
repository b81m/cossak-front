<template>
  <HeaderForPage/>
  <main class="container mb-5">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <h1 class="workspace-title mb-0">Галерея грамот</h1>
      <div class="d-flex flex-wrap gap-2">
        <button
          v-if="hasFailedItems"
          type="button"
          class="btn btn-outline-primary"
          :disabled="busy || isRetryingFailed || serviceAvailable === false"
          @click="retryAllFailed"
        >
          {{ isRetryingFailed ? 'Перезапускаем…' : 'Повторить все с ошибкой' }}
        </button>
        <router-link :to="{ name: 'Upload' }" class="btn btn-primary">Загрузить грамоту</router-link>
      </div>
    </div>

    <div v-if="serviceAvailable === false" class="alert alert-warning" role="status">
      Сервис распознавания временно недоступен. Новые и повторные задачи могут завершиться с ошибкой.
    </div>

    <form class="gallery-search mb-4" role="search" @submit.prevent="search">
      <label for="transcriptSearch" class="form-label">Поиск по расшифровке</label>
      <div class="d-flex flex-wrap gap-2">
        <input
          id="transcriptSearch"
          v-model="queryInput"
          type="search"
          class="form-control search-input"
          placeholder="Поиск по тексту расшифровки…"
        >
        <button type="submit" class="btn btn-outline-primary" :disabled="busy">Найти</button>
        <button
          v-if="query || queryInput"
          type="button"
          class="btn btn-outline-secondary"
          :disabled="busy"
          @click="clearSearch"
        >
          Сбросить
        </button>
      </div>
    </form>

    <div v-if="deleteError" class="alert alert-danger" role="alert">{{ deleteError }}</div>
    <div v-if="retryError" class="alert alert-danger" role="alert">{{ retryError }}</div>
    <p v-if="deleteMessage" class="alert alert-success py-2" role="status">{{ deleteMessage }}</p>
    <p v-if="retryMessage" class="alert alert-success py-2" role="status">{{ retryMessage }}</p>
    <p v-if="isLoading" role="status">Загружаем грамоты…</p>
    <div v-else-if="loadError" class="alert alert-danger d-flex flex-wrap align-items-center justify-content-between gap-2">
      <p class="mb-0" role="alert">{{ loadError }}</p>
      <button type="button" class="btn btn-outline-danger btn-sm" @click="loadPage()">Повторить загрузку</button>
    </div>
    <p v-else-if="!items.length" class="gallery-empty text-muted mb-0">
      {{ query ? 'По этому запросу ничего не найдено.' : 'Загруженных грамот пока нет.' }}
    </p>
    <ul v-else class="list-group shadow-sm">
      <li v-for="image in items" :key="image.id" class="list-group-item p-3">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div class="document-summary">
            <h2 class="h5 mb-2">
              <router-link
                class="document-preview"
                :to="{ name: 'CertificateInfo', params: { imageId: image.id }, query: $route.query }"
              >
                {{ image.textPreview || 'Грамота № ' + image.id }}
              </router-link>
            </h2>
            <div class="d-flex flex-wrap align-items-center gap-2 text-muted small">
              <time v-if="image.creationDate" :datetime="image.creationDate">{{ formatDate(image.creationDate) }}</time>
              <span class="recognition-status" :data-status="image.status">{{ recognitionLabels[image.status] }}</span>
              <span v-if="image.textPreview">Грамота № {{ image.id }}</span>
            </div>
            <p v-if="image.status === 'FAILED' && image.errorMessage" class="text-danger small mt-1 mb-0">
              {{ image.errorMessage }}
            </p>
          </div>
          <div v-if="confirmDeleteId === image.id" class="d-flex align-items-center gap-2">
            <button type="button" class="btn btn-danger btn-sm" :disabled="busy" @click="deleteImage(image.id)">
              {{ deletingId === image.id ? 'Удаляем…' : 'Подтвердить' }}
            </button>
            <button type="button" class="btn btn-outline-secondary btn-sm" :disabled="busy" @click="confirmDeleteId = null">
              Отмена
            </button>
          </div>
          <button
            v-else
            type="button"
            class="btn btn-outline-danger btn-sm"
            :disabled="busy"
            @click="confirmDeleteId = image.id"
          >
            {{ deletingId === image.id ? 'Удаляем…' : 'Удалить' }}
          </button>
        </div>
      </li>
    </ul>

    <nav v-if="!isLoading && !loadError && (page > 0 || hasNext)" class="d-flex flex-wrap align-items-center justify-content-center gap-3 mt-4" aria-label="Страницы галереи">
      <button type="button" class="btn btn-outline-secondary btn-sm" :disabled="busy || page === 0" @click="goToPage(page - 1)">
        Назад
      </button>
      <span class="text-muted small">Страница {{ page + 1 }}</span>
      <button type="button" class="btn btn-outline-secondary btn-sm" :disabled="busy || !hasNext" @click="goToPage(page + 1)">
        Вперёд
      </button>
    </nav>
  </main>
</template>

<script>
import api from '@/api/axios';
import { isRecognitionActive, recognitionLabels } from '@/api/recognition';
import HeaderForPage from '@/components/HeaderForPages.vue';

const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'UTC' });
const PAGE_SIZE = 20;
const MAX_PAGE = Math.floor(2147483647 / PAGE_SIZE);
const REFRESH_DELAY = 4000;

export default {
  name: 'AllCertificates',
  components: { HeaderForPage },
  data() {
    return {
      recognitionLabels,
      items: [],
      hasNext: false,
      queryInput: '',
      isLoading: true,
      isRetryingFailed: false,
      serviceAvailable: null,
      deletingId: null,
      confirmDeleteId: null,
      loadError: '',
      deleteError: '',
      deleteMessage: '',
      retryError: '',
      retryMessage: '',
      request: new AbortController(),
      pageRequest: null,
      refreshTimer: null
    };
  },
  computed: {
    query() {
      const value = this.$route.query.q;
      return typeof value === 'string' ? value.trim() : '';
    },
    page() {
      const value = this.$route.query.page;
      if (typeof value !== 'string' || !/^\d+$/.test(value)) return 0;

      const index = Number(value) - 1;
      return index >= 0 && index <= MAX_PAGE ? index : 0;
    },
    busy() {
      return this.isLoading || this.deletingId !== null || this.isRetryingFailed;
    },
    hasActiveItems() {
      return this.items.some((item) => isRecognitionActive(item.status));
    },
    hasFailedItems() {
      return this.items.some((item) => item.status === 'FAILED');
    },
    requestOptions() {
      return { signal: this.request.signal, timeout: 15000 };
    }
  },
  watch: {
    '$route.query': {
      immediate: true,
      handler() {
        if (this.$route.name !== 'AllCertificates') return;
        this.queryInput = this.query;
        this.loadPage();
      }
    }
  },
  mounted() {
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.loadServiceStatus();
  },
  beforeUnmount() {
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    clearTimeout(this.refreshTimer);
    this.request.abort();
    this.pageRequest?.abort();
  },
  methods: {
    formatDate(date) {
      const parsedDate = new Date(date);
      return Number.isNaN(parsedDate.getTime()) ? date : dateFormat.format(parsedDate);
    },
    async loadServiceStatus() {
      try {
        const response = await api.get('/cossak/service-status', this.requestOptions);
        if (!this.request.signal.aborted && typeof response?.data?.available === 'boolean') {
          this.serviceAvailable = response.data.available;
        }
      } catch {
        // Ignore auxiliary status errors
      }
    },
    async retryAllFailed() {
      if (this.busy || this.isRetryingFailed) return;
      this.isRetryingFailed = true;
      this.retryError = '';
      this.retryMessage = '';

      try {
        await api.post('/cossak/retry-failed', null, this.requestOptions);
        if (this.request.signal.aborted) return;
        this.retryMessage = 'Повторное распознавание запущено для задач с ошибкой.';
        await this.loadPage();
      } catch {
        if (!this.request.signal.aborted) {
          this.retryError = 'Не удалось перезапустить задачи с ошибкой.';
        }
      } finally {
        this.isRetryingFailed = false;
      }
    },
    scheduleRefresh() {
      clearTimeout(this.refreshTimer);
      if (this.hasActiveItems && !this.request.signal.aborted && !document.hidden) {
        this.refreshTimer = setTimeout(() => this.loadPage({ silent: true }), REFRESH_DELAY);
      }
    },
    onVisibilityChange() {
      if (document.hidden) {
        clearTimeout(this.refreshTimer);
      } else if (!this.isLoading && this.hasActiveItems && !this.request.signal.aborted) {
        this.loadPage({ silent: true });
      }
    },
    async loadPage({ silent = false } = {}) {
      clearTimeout(this.refreshTimer);
      this.pageRequest?.abort();
      this.pageRequest = new AbortController();
      const { signal } = this.pageRequest;

      if (!silent) {
        this.confirmDeleteId = null;
        this.isLoading = true;
        this.loadError = '';
      }

      try {
        const params = { page: this.page, size: PAGE_SIZE, q: this.query || undefined };
        const { data } = await api.get('/cossak/history', { ...this.requestOptions, signal, params });
        if (signal.aborted) return;
        this.items = data.items;
        this.hasNext = data.hasNext;
        this.scheduleRefresh();
      } catch {
        if (!signal.aborted && !silent) this.loadError = 'Не удалось загрузить список грамот.';
      } finally {
        if (!signal.aborted && !silent) this.isLoading = false;
      }
    },
    pageLocation(page, query = this.query) {
      return { name: 'AllCertificates', query: { q: query || undefined, page: page ? page + 1 : undefined } };
    },
    goToPage(page) {
      return this.$router.push(this.pageLocation(page));
    },
    search() {
      if (this.busy) return;
      this.confirmDeleteId = null;
      this.deleteError = '';
      this.deleteMessage = '';
      const query = this.queryInput.trim();
      this.queryInput = query;
      if (this.page === 0 && query === this.query) return this.loadPage();
      return this.$router.push(this.pageLocation(0, query));
    },
    clearSearch() {
      this.queryInput = '';
      this.search();
    },
    async deleteImage(imageId) {
      if (this.busy) return;

      this.deletingId = imageId;
      this.confirmDeleteId = null;
      this.deleteError = '';
      this.deleteMessage = '';
      const location = this.$route.fullPath;
      const shouldGoBack = this.page > 0 && this.items.length === 1;

      try {
        await api.delete('/cossak/' + encodeURIComponent(imageId), this.requestOptions);
        if (this.request.signal.aborted) return;
        this.deleteMessage = 'Грамота удалена.';
        if (shouldGoBack && this.$route.fullPath === location) {
          await this.$router.replace(this.pageLocation(this.page - 1));
        } else {
          await this.loadPage();
        }
      } catch {
        if (!this.request.signal.aborted) this.deleteError = 'Не удалось удалить грамоту.';
      } finally {
        this.deletingId = null;
      }
    }
  }
};
</script>

<style scoped>
.gallery-search,
.gallery-empty {
  padding: clamp(1rem, 3vw, 1.5rem);
  border: 1px solid var(--archive-border);
  border-radius: 1rem;
  background: var(--archive-surface);
}

.search-input {
  flex: 1 1 18rem;
  min-width: 0;
}

.list-group {
  --bs-list-group-bg: var(--archive-surface);
  --bs-list-group-border-radius: 1rem;
}

.document-summary {
  min-width: 0;
  flex: 1 1 18rem;
}

.document-preview {
  white-space: pre-line;
  overflow-wrap: anywhere;
  text-decoration: none;
}

.document-preview:hover {
  text-decoration: underline;
  text-underline-offset: 0.18em;
}
</style>
