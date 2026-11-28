<template>
  <HeaderForPage :before-logout="confirmLogout"/>
  <main class="container mb-5">
    <router-link :to="{ name: 'AllCertificates', query: $route.query }" class="d-inline-block mb-3">К галерее</router-link>
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
      <h1 class="workspace-title mb-0">Грамота<span v-if="certificate"> № {{ certificate.id }}</span></h1>
      <p v-if="certificate" role="status" class="d-flex align-items-center gap-2 mb-0">
        <span class="recognition-status" :data-status="status">{{ recognitionLabels[status] }}</span>
        <span v-if="activeRecognition" class="spinner-border spinner-border-sm text-secondary" aria-hidden="true"></span>
      </p>
    </div>

    <p v-if="isLoading" role="status">Загружаем грамоту…</p>
    <div v-if="loadError" class="alert alert-danger">
      <p class="mb-2" role="alert">{{ loadError }}</p>
      <button v-if="!isMissing" type="button" class="btn btn-outline-danger btn-sm" @click="loadDetails">
        Повторить загрузку
      </button>
    </div>

    <template v-if="certificate">
      <div class="row g-4 align-items-start">
        <div class="col-12 col-lg-6">
          <ScanViewer
            v-if="originalScanSrc || processedScanSrc"
            :original-src="originalScanSrc"
            :processed-src="processedScanSrc"
          />
        </div>

        <div class="col-12 col-lg-6">
          <section class="card shadow-sm">
            <div v-if="status === 'FAILED'" class="card-body">
              <h2 class="h5 mb-3">Расшифровка</h2>
              <div class="transcript-state transcript-state-error mb-3" role="alert">
                <p class="fw-semibold mb-1">
                  {{ serviceAvailable === false ? 'Сервис распознавания недоступен' : 'Ошибка распознавания' }}
                </p>
                <p class="mb-0 small">
                  {{ certificate.errorMessage || 'Не удалось обработать изображение. Попробуйте запустить распознавание повторно.' }}
                </p>
              </div>
              <p v-if="statusError" class="text-danger small mb-3" role="alert">{{ statusError }}</p>
              <button
                type="button"
                class="btn btn-primary"
                :disabled="isRetrying"
                @click="retryRecognition"
              >
                {{ isRetrying ? 'Запускаем…' : 'Повторить распознавание' }}
              </button>
            </div>

            <div v-else-if="activeRecognition" class="card-body">
              <h2 class="h5 mb-3">Расшифровка</h2>
              <div class="transcript-state mb-3" role="status">
                <div class="d-flex align-items-center gap-2 mb-1">
                  <span class="spinner-border spinner-border-sm text-secondary" aria-hidden="true"></span>
                  <span class="fw-semibold">Распознаём текст грамоты…</span>
                </div>
                <p class="text-muted small mb-0">Статус обновится автоматически, как только обработка завершится.</p>
              </div>
              <p v-if="statusError" class="text-danger small mb-3" role="alert">{{ statusError }}</p>
              <button
                v-if="statusError && !isMissing"
                type="button"
                class="btn btn-outline-primary btn-sm"
                @click="checkStatus"
              >
                Обновить статус
              </button>
            </div>

            <div v-else-if="status === 'DONE' && isEmptyTranscript && !isEditingEmpty" class="card-body">
              <h2 class="h5 mb-3">Расшифровка</h2>
              <div class="transcript-state mb-3" role="status">
                <p class="fw-semibold mb-1">Текст на изображении не найден</p>
                <p class="text-muted small mb-0">
                  Попробуйте загрузить более чёткий скан или введите текст расшифровки вручную.
                </p>
              </div>
              <button type="button" class="btn btn-outline-primary btn-sm" @click="isEditingEmpty = true">
                Ввести текст вручную
              </button>
            </div>

            <form v-else-if="status === 'DONE'" class="card-body" @submit.prevent="saveTranscript">
              <h2 class="h5">Расшифровка</h2>
              <label for="transcript" class="form-label">Текст грамоты</label>
              <textarea
                id="transcript"
                v-model="draft"
                class="form-control mb-3"
                rows="10"
                :disabled="isSaving"
                @input="transcriptMessage = ''; transcriptError = ''"
              ></textarea>

              <div class="d-flex flex-wrap gap-2">
                <button type="submit" class="btn btn-primary" :disabled="!canSave">
                  {{ isSaving ? 'Сохраняем…' : 'Сохранить' }}
                </button>
                <button
                  v-if="hasUnsavedChanges"
                  type="button"
                  class="btn btn-outline-secondary"
                  :disabled="isSaving || isDownloading"
                  @click="resetDraft"
                >
                  Сбросить правки
                </button>
                <button
                  type="button"
                  class="btn btn-outline-primary"
                  :disabled="isDownloading || isSaving"
                  @click="downloadTranscript"
                >
                  {{ isDownloading ? 'Скачиваем…' : 'Скачать TXT' }}
                </button>
              </div>
              <p v-if="hasUnsavedChanges && draft.trim().length === 0" class="text-danger small mt-2 mb-0" role="alert">
                Текст не может быть пустым.
              </p>
              <p v-else-if="hasUnsavedChanges" class="form-text mb-0" role="status">
                Есть несохранённые изменения. В TXT скачивается сохранённый текст.
              </p>
              <p v-if="transcriptMessage" class="text-success mt-3 mb-0" role="status">{{ transcriptMessage }}</p>
              <p v-if="transcriptError" class="text-danger mt-3 mb-0" role="alert">{{ transcriptError }}</p>

              <details v-if="certificate.originalText && certificate.originalText !== certificate.text" class="mt-3">
                <summary>Показать исходный распознанный текст</summary>
                <p class="original-text mt-2 mb-2">{{ certificate.originalText }}</p>
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :disabled="isSaving || isDownloading"
                  @click="restoreOriginalText"
                >
                  Подставить исходный текст
                </button>
              </details>
            </form>
          </section>
        </div>
      </div>
    </template>
  </main>
</template>

<script>
import HeaderForPage from '@/components/HeaderForPages.vue';
import ScanViewer from '@/components/ScanViewer.vue';
import api from '@/api/axios';
import { isRecognitionActive, recognitionLabels } from '@/api/recognition';

const POLL_DELAY = 2000;

export default {
  name: 'CertificateInfo',
  components: { HeaderForPage, ScanViewer },
  data() {
    return {
      recognitionLabels,
      certificate: null,
      status: null,
      serviceAvailable: null,
      originalObjectUrl: '',
      processedObjectUrl: '',
      draft: '',
      approvedLogoutDraft: null,
      isLoading: true,
      isSaving: false,
      isDownloading: false,
      isRetrying: false,
      isMissing: false,
      isEditingEmpty: false,
      loadError: '',
      statusError: '',
      transcriptError: '',
      transcriptMessage: '',
      request: new AbortController(),
      pollTimer: null
    };
  },
  computed: {
    endpoint() {
      return '/cossak/' + encodeURIComponent(this.$route.params.imageId);
    },
    requestOptions() {
      return { signal: this.request.signal, timeout: 15000 };
    },
    activeRecognition() {
      return isRecognitionActive(this.status);
    },
    originalScanSrc() {
      return this.originalObjectUrl || this.imageUrl(this.certificate?.originalImage);
    },
    processedScanSrc() {
      return this.processedObjectUrl || this.imageUrl(this.certificate?.translatedImage);
    },
    isEmptyTranscript() {
      return !(this.certificate?.text || '').trim();
    },
    hasUnsavedChanges() {
      return this.draft !== (this.certificate?.text ?? '');
    },
    canSave() {
      return this.hasUnsavedChanges && this.draft.trim().length > 0 && !this.draft.includes(String.fromCharCode(0)) &&
        !this.isSaving && !this.isDownloading;
    }
  },
  watch: {
    hasUnsavedChanges: {
      flush: 'sync',
      handler(dirty) {
        if (dirty) window.addEventListener('beforeunload', this.warnBeforeUnload);
        else window.removeEventListener('beforeunload', this.warnBeforeUnload);
      }
    }
  },
  beforeRouteLeave(to) {
    if (to.name === 'Login' && this.approvedLogoutDraft === this.draft) return true;
    return this.confirmDiscard();
  },
  beforeRouteUpdate(to, from) {
    if (to.params.imageId !== from.params.imageId) return this.confirmDiscard();
  },
  mounted() {
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.loadDetails();
  },
  beforeUnmount() {
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('beforeunload', this.warnBeforeUnload);
    clearTimeout(this.pollTimer);
    this.revokeImageUrls();
    this.request.abort();
  },
  methods: {
    confirmDiscard() {
      return !this.hasUnsavedChanges || window.confirm('В грамоте есть несохранённые правки. Покинуть карточку?');
    },
    confirmLogout() {
      if (!this.confirmDiscard()) return false;
      this.approvedLogoutDraft = this.draft;
      return true;
    },
    warnBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = true;
    },
    imageUrl(data) {
      return data ? 'data:' + this.certificate.fileType + ';base64,' + data : '';
    },
    revokeImageUrls() {
      if (typeof URL.revokeObjectURL === 'function') {
        if (this.originalObjectUrl) URL.revokeObjectURL(this.originalObjectUrl);
        if (this.processedObjectUrl) URL.revokeObjectURL(this.processedObjectUrl);
      }
      this.originalObjectUrl = '';
      this.processedObjectUrl = '';
    },
    async fetchImageBlobUrl(url) {
      try {
        const response = await api.get(url, { ...this.requestOptions, responseType: 'blob' });
        const blob = response?.data;
        if (this.request.signal.aborted || !(blob instanceof Blob) || blob.size === 0) return '';
        if (typeof URL.createObjectURL !== 'function') return '';
        return URL.createObjectURL(blob);
      } catch {
        return '';
      }
    },
    async loadBinaryImages(includeTranslated) {
      this.revokeImageUrls();
      const [originalUrl, processedUrl] = await Promise.all([
        this.fetchImageBlobUrl(this.endpoint + '/original'),
        includeTranslated ? this.fetchImageBlobUrl(this.endpoint + '/translated') : Promise.resolve('')
      ]);
      if (this.request.signal.aborted) {
        if (typeof URL.revokeObjectURL === 'function') {
          if (originalUrl) URL.revokeObjectURL(originalUrl);
          if (processedUrl) URL.revokeObjectURL(processedUrl);
        }
        return;
      }
      this.originalObjectUrl = originalUrl;
      this.processedObjectUrl = processedUrl;
    },
    async checkServiceStatus() {
      try {
        const response = await api.get('/cossak/service-status', this.requestOptions);
        if (!this.request.signal.aborted && typeof response?.data?.available === 'boolean') {
          this.serviceAvailable = response.data.available;
        }
      } catch {
        // Ignore auxiliary status errors
      }
    },
    applyStatus(status) {
      this.status = status;
      this.scheduleStatusCheck();
    },
    scheduleStatusCheck() {
      clearTimeout(this.pollTimer);
      if (this.activeRecognition && !this.isMissing && !this.request.signal.aborted && !document.hidden) {
        this.pollTimer = setTimeout(() => this.checkStatus(), POLL_DELAY);
      }
    },
    onVisibilityChange() {
      if (document.hidden) {
        clearTimeout(this.pollTimer);
      } else if (this.activeRecognition && !this.isMissing && !this.request.signal.aborted) {
        this.checkStatus();
      }
    },
    resetDraft() {
      this.draft = this.certificate?.text ?? '';
      this.transcriptMessage = '';
      this.transcriptError = '';
    },
    restoreOriginalText() {
      if (!this.certificate?.originalText) return;
      this.draft = this.certificate.originalText;
      this.transcriptMessage = '';
      this.transcriptError = '';
    },
    async loadDetails() {
      clearTimeout(this.pollTimer);
      this.isLoading = true;
      this.loadError = '';
      this.statusError = '';

      try {
        const { data } = await api.get(this.endpoint, this.requestOptions);
        if (this.request.signal.aborted) return;
        this.certificate = data;
        this.draft = data.text ?? '';
        this.isEditingEmpty = false;
        this.applyStatus(data.status);
        if (data.status === 'FAILED') this.checkServiceStatus();
        if (!data.originalImage) this.loadBinaryImages(data.status === 'DONE' && !data.translatedImage);
      } catch (error) {
        if (this.request.signal.aborted) return;
        this.isMissing = error.response?.status === 404;
        this.loadError = this.isMissing ? 'Грамота не найдена.' : 'Не удалось загрузить грамоту.';
        if (this.isMissing) this.certificate = null;
      } finally {
        this.isLoading = false;
      }
    },
    async checkStatus() {
      this.statusError = '';

      try {
        const { data } = await api.get(this.endpoint + '/status', this.requestOptions);
        if (this.request.signal.aborted) return;
        if (this.certificate && 'errorMessage' in data) {
          this.certificate.errorMessage = data.errorMessage ?? '';
        }
        this.applyStatus(data.status);
        if (data.status === 'DONE') await this.loadDetails();
        else if (data.status === 'FAILED') this.checkServiceStatus();
      } catch (error) {
        if (this.request.signal.aborted) return;
        this.isMissing = error.response?.status === 404;
        this.statusError = this.isMissing ? 'Грамота больше недоступна.' : 'Не удалось обновить статус распознавания.';
        this.scheduleStatusCheck();
      }
    },
    async retryRecognition() {
      if (this.isRetrying) return;
      this.isRetrying = true;
      this.statusError = '';

      try {
        const { data } = await api.post(this.endpoint + '/retry', null, this.requestOptions);
        if (this.request.signal.aborted) return;
        if (this.certificate) this.certificate.errorMessage = '';
        this.applyStatus(data.status);
      } catch (error) {
        if (this.request.signal.aborted) return;
        if (error.response?.status === 409) {
          await this.loadDetails();
        } else {
          this.statusError = 'Не удалось запустить распознавание повторно.';
        }
      } finally {
        this.isRetrying = false;
      }
    },
    async saveTranscript() {
      if (!this.canSave) return;
      const text = this.draft;
      this.isSaving = true;
      this.transcriptError = '';
      this.transcriptMessage = '';

      try {
        await api.put(this.endpoint + '/transcript', { text }, this.requestOptions);
        if (this.request.signal.aborted) return;
        this.certificate.text = text;
        this.transcriptMessage = 'Расшифровка сохранена.';
      } catch {
        if (!this.request.signal.aborted) this.transcriptError = 'Не удалось сохранить расшифровку.';
      } finally {
        this.isSaving = false;
      }
    },
    async downloadTranscript() {
      if (this.isDownloading || this.isSaving) return;
      this.isDownloading = true;
      this.transcriptError = '';
      const filename = 'transcript-' + this.certificate.id + '.txt';

      try {
        const { data } = await api.get(this.endpoint + '/transcript', { ...this.requestOptions, responseType: 'blob' });
        if (this.request.signal.aborted) return;
        const url = URL.createObjectURL(data);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch {
        if (!this.request.signal.aborted) this.transcriptError = 'Не удалось скачать расшифровку.';
      } finally {
        this.isDownloading = false;
      }
    }
  }
};
</script>

<style scoped>
.transcript-state {
  padding: 1rem 1.1rem;
  border: 1px solid var(--archive-border);
  border-radius: 0.8rem;
  background: #f5f5ee;
}

.transcript-state-error {
  border-color: #e4b9b4;
  background: #fdf6f5;
  color: #842d24;
}

.original-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
