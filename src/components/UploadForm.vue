<template>
  <HeaderForPage/>
  <main class="container mb-5">
    <section class="card shadow-sm mx-auto upload-card">
      <div class="card-body">
        <h1 class="workspace-title mb-4">Загрузить грамоту</h1>
        <form @submit.prevent="onUpload">
          <div
            class="file-panel mb-4"
            :class="{ dragging: isDragging }"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="onFileDrop"
          >
            <label for="fileInput" class="form-label">Изображение грамоты</label>
            <input
              id="fileInput"
              ref="fileInput"
              type="file"
              class="form-control"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              aria-describedby="fileHint"
              :disabled="isLoading"
              @change="onFileSelected"
            >
            <p id="fileHint" class="form-text mb-0">Перетащите файл сюда или выберите на диске. JPG или PNG, до 20 МБ.</p>

            <div v-if="selectedFile" class="file-preview mt-3 d-flex align-items-center gap-3">
              <img v-if="previewUrl" :src="previewUrl" alt="Предпросмотр выбранной грамоты" class="preview-thumb rounded">
              <div class="small">
                <div class="fw-semibold text-break">{{ selectedFile.name }}</div>
                <div class="text-muted">{{ formattedSize }}</div>
              </div>
            </div>
          </div>

          <div v-if="isLoading && uploadProgress !== null" class="progress mb-3" role="progressbar" :aria-valuenow="uploadProgress" aria-valuemin="0" aria-valuemax="100">
            <div class="progress-bar" :style="{ width: uploadProgress + '%' }">{{ uploadProgress }}%</div>
          </div>

          <div v-if="errorMessage" class="alert alert-danger" role="alert">{{ errorMessage }}</div>
          <button type="submit" class="btn btn-primary w-100" :disabled="!selectedFile || isLoading">
            {{ isLoading ? 'Отправляем…' : 'Загрузить и распознать' }}
          </button>
          <span v-if="isLoading" class="visually-hidden" role="status">Отправляем изображение</span>
        </form>
      </div>
    </section>
  </main>
</template>

<script>
import api from '@/api/axios';
import HeaderForPage from '@/components/HeaderForPages.vue';

const MAX_FILE_SIZE = 20 * 1024 * 1024;

export default {
  components: { HeaderForPage },
  data() {
    return {
      selectedFile: null,
      previewUrl: '',
      isDragging: false,
      isLoading: false,
      uploadProgress: null,
      errorMessage: '',
      request: null
    };
  },
  computed: {
    formattedSize() {
      if (!this.selectedFile) return '';
      const bytes = this.selectedFile.size;
      if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' КБ';
      return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
    }
  },
  beforeUnmount() {
    this.revokePreview();
    this.request?.abort();
  },
  methods: {
    revokePreview() {
      if (this.previewUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(this.previewUrl);
      }
      this.previewUrl = '';
    },
    validateAndSetFile(file, inputEl = null) {
      this.revokePreview();
      this.selectedFile = null;
      this.errorMessage = '';

      if (!file) return;
      if (!/\.(jpe?g|png)$/i.test(file.name)) {
        this.errorMessage = 'Выберите изображение в формате JPG или PNG.';
      } else if (file.size === 0) {
        this.errorMessage = 'Файл пуст. Выберите другое изображение.';
      } else if (file.size > MAX_FILE_SIZE) {
        this.errorMessage = 'Размер файла превышает 20 МБ.';
      } else {
        this.selectedFile = file;
        if (typeof URL.createObjectURL === 'function') {
          this.previewUrl = URL.createObjectURL(file);
        }
        return;
      }

      if (inputEl) inputEl.value = '';
    },
    onFileSelected(event) {
      this.validateAndSetFile(event.target.files[0], event.target);
    },
    onFileDrop(event) {
      this.isDragging = false;
      if (this.isLoading) return;
      const file = event.dataTransfer?.files?.[0];
      this.validateAndSetFile(file, this.$refs.fileInput);
    },
    async onUpload() {
      if (!this.selectedFile || this.isLoading) return;

      this.isLoading = true;
      this.uploadProgress = 0;
      this.errorMessage = '';
      this.request = new AbortController();
      const { signal } = this.request;
      const formData = new FormData();
      formData.append('cossakImage', this.selectedFile);

      try {
        const { data } = await api.post('/cossak/add', formData, {
          signal,
          onUploadProgress: (event) => {
            if (event.total) {
              this.uploadProgress = Math.round((event.loaded * 100) / event.total);
            }
          }
        });
        if (data?.id == null) throw new Error('Missing certificate ID');
        if (signal.aborted) return;

        await this.$router.push({ name: 'CertificateInfo', params: { imageId: data.id } });
      } catch (error) {
        if (signal.aborted) return;
        const status = error.response?.status;
        if (status === 413) {
          this.errorMessage = 'Файл слишком большой для загрузки. Выберите файл меньшего размера.';
        } else if (status === 400 || status === 415) {
          this.errorMessage = 'Сервер не принял изображение. Проверьте, что файл открывается и сохранён в JPG или PNG.';
        } else {
          this.errorMessage = 'Не удалось отправить изображение. Проверьте соединение и попробуйте позже.';
        }
      } finally {
        this.isLoading = false;
        this.uploadProgress = null;
      }
    }
  }
};
</script>

<style scoped>
.upload-card {
  max-width: 38rem;
}

.file-panel {
  padding: clamp(0.9rem, 3vw, 1.35rem);
  border: 1px dashed #a2ad9e;
  border-radius: 0.8rem;
  background: #f5f5ee;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.file-panel.dragging {
  border-color: var(--archive-accent);
  background: #e9efe6;
}

.preview-thumb {
  width: 3.5rem;
  height: 3.5rem;
  object-fit: cover;
  border: 1px solid var(--archive-border);
}

.progress-bar {
  background-color: var(--archive-accent);
}
</style>
