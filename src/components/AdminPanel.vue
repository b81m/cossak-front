<template>
  <HeaderForPage/>
  <main class="container mb-5">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <div>
        <h1 class="workspace-title mb-1">Панель администратора</h1>
        <p v-if="institutionName" class="text-muted mb-0">Заведение: {{ institutionName }}</p>
      </div>
    </div>

    <div class="nav nav-tabs mb-4" role="tablist" aria-label="Разделы панели администратора">
      <button
        type="button"
        role="tab"
        class="nav-link"
        :class="{ active: activeTab === 'users' }"
        :aria-selected="activeTab === 'users'"
        @click="activeTab = 'users'"
      >
        Сотрудники
      </button>
      <button
        type="button"
        role="tab"
        class="nav-link"
        :class="{ active: activeTab === 'images' }"
        :aria-selected="activeTab === 'images'"
        @click="switchToImagesTab"
      >
        Документы заведения
      </button>
    </div>

    <section v-if="activeTab === 'users'" aria-label="Управление сотрудниками">
      <div class="row g-4">
        <div class="col-lg-5">
          <div class="card shadow-sm">
            <div class="card-body">
              <h2 class="h4 mb-3">Добавить сотрудника</h2>
              <form novalidate @submit.prevent="handleCreateUser">
                <fieldset :disabled="isCreatingUser">
                  <div class="mb-3">
                    <label for="staffUsername" class="form-label">Имя пользователя</label>
                    <input
                      id="staffUsername"
                      v-model.trim="newUser.username"
                      type="text"
                      class="form-control"
                      :class="{ 'is-invalid': formErrors.username }"
                      required
                    >
                    <p v-if="!formErrors.username" class="form-text mb-0">От 3 до 50 символов.</p>
                    <p v-if="formErrors.username" class="invalid-feedback" role="alert">{{ formErrors.username }}</p>
                  </div>

                  <div class="mb-3">
                    <label for="staffEmail" class="form-label">Электронная почта</label>
                    <input
                      id="staffEmail"
                      v-model.trim="newUser.email"
                      type="email"
                      class="form-control"
                      :class="{ 'is-invalid': formErrors.email }"
                      required
                    >
                    <p v-if="formErrors.email" class="invalid-feedback" role="alert">{{ formErrors.email }}</p>
                  </div>

                  <div class="mb-3">
                    <label for="staffPassword" class="form-label">Пароль</label>
                    <div class="input-group has-validation">
                      <input
                        id="staffPassword"
                        v-model="newUser.password"
                        :type="showPassword ? 'text' : 'password'"
                        class="form-control"
                        :class="{ 'is-invalid': formErrors.password }"
                        required
                      >
                      <button
                        type="button"
                        class="btn btn-outline-secondary password-toggle"
                        :aria-pressed="showPassword"
                        @click="showPassword = !showPassword"
                      >
                        {{ showPassword ? 'Скрыть' : 'Показать' }}
                      </button>
                    </div>
                    <p v-if="formErrors.password" class="invalid-feedback d-block" role="alert">
                      {{ formErrors.password }}
                    </p>
                    <ul class="password-rules-list mt-2 mb-0">
                      <li
                        v-for="rule in passwordRules"
                        :key="rule.key"
                        :class="{ 'rule-valid': rule.valid }"
                      >
                        {{ rule.label }}
                      </li>
                    </ul>
                  </div>

                  <div class="mb-3">
                    <label for="staffRole" class="form-label">Роль</label>
                    <select id="staffRole" v-model="newUser.role" class="form-select">
                      <option value="USER">Сотрудник (USER)</option>
                      <option value="ADMIN">Администратор (ADMIN)</option>
                    </select>
                  </div>

                  <div v-if="createError" class="alert alert-danger py-2" role="alert">{{ createError }}</div>
                  <p v-if="createMessage" class="alert alert-success py-2" role="status">{{ createMessage }}</p>

                  <button type="submit" class="btn btn-primary w-100">
                    {{ isCreatingUser ? 'Добавляем…' : 'Добавить сотрудника' }}
                  </button>
                </fieldset>
              </form>
            </div>
          </div>
        </div>

        <div class="col-lg-7">
          <div class="card shadow-sm">
            <div class="card-body">
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h2 class="h4 mb-0">Пользователи заведения</h2>
                <button
                  type="button"
                  class="btn btn-outline-secondary btn-sm"
                  :disabled="isLoadingUsers"
                  @click="loadUsers"
                >
                  Обновить
                </button>
              </div>

              <div v-if="usersActionError" class="alert alert-danger py-2" role="alert">{{ usersActionError }}</div>
              <p v-if="usersActionMessage" class="alert alert-success py-2" role="status">{{ usersActionMessage }}</p>

              <p v-if="isLoadingUsers" role="status">Загружаем список сотрудников…</p>
              <div v-else-if="usersError" class="alert alert-danger d-flex flex-wrap align-items-center justify-content-between gap-2">
                <span role="alert">{{ usersError }}</span>
                <button type="button" class="btn btn-outline-danger btn-sm" @click="loadUsers">Повторить</button>
              </div>
              <p v-else-if="!users.length" class="text-muted mb-0">В заведении пока нет пользователей.</p>
              <div v-else class="table-responsive">
                <table class="table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Пользователь</th>
                      <th>Почта</th>
                      <th>Роль</th>
                      <th class="text-end">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="user in users" :key="user.id">
                      <td>
                        <div class="fw-semibold">
                          {{ user.username }}
                          <span v-if="isCurrentUser(user)" class="badge text-bg-secondary ms-1">Вы</span>
                        </div>
                      </td>
                      <td class="text-muted small">{{ user.email }}</td>
                      <td>
                        <select
                          class="form-select form-select-sm role-select"
                          :value="user.role"
                          :disabled="isCurrentUser(user) || updatingUserId === user.id || unlinkingUserId === user.id"
                          :aria-label="'Роль пользователя ' + user.username"
                          @change="changeUserRole(user, $event.target.value)"
                        >
                          <option value="USER">USER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                      <td class="text-end">
                        <div v-if="confirmUnlinkId === user.id" class="d-inline-flex gap-1">
                          <button
                            type="button"
                            class="btn btn-danger btn-sm"
                            :disabled="unlinkingUserId === user.id"
                            @click="unlinkUser(user)"
                          >
                            {{ unlinkingUserId === user.id ? 'Отвязываем…' : 'Подтвердить' }}
                          </button>
                          <button
                            type="button"
                            class="btn btn-outline-secondary btn-sm"
                            :disabled="unlinkingUserId === user.id"
                            @click="confirmUnlinkId = null"
                          >
                            Отмена
                          </button>
                        </div>
                        <button
                          v-else
                          type="button"
                          class="btn btn-outline-danger btn-sm"
                          :disabled="isCurrentUser(user) || unlinkingUserId === user.id"
                          @click="confirmUnlinkId = user.id"
                        >
                          Отвязать от заведения
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section v-else aria-label="Документы заведения">
      <form class="mb-4" role="search" @submit.prevent="searchImages">
        <label for="adminImageSearch" class="form-label">Поиск по расшифровке</label>
        <div class="d-flex flex-wrap gap-2">
          <input
            id="adminImageSearch"
            v-model="imageQueryInput"
            type="search"
            class="form-control search-input"
            placeholder="Поиск по тексту документов заведения…"
          >
          <button type="submit" class="btn btn-outline-primary" :disabled="isLoadingImages">Найти</button>
          <button
            v-if="imageQuery || imageQueryInput"
            type="button"
            class="btn btn-outline-secondary"
            :disabled="isLoadingImages"
            @click="clearImageSearch"
          >
            Сбросить
          </button>
        </div>
      </form>

      <p v-if="isLoadingImages" role="status">Загружаем документы заведения…</p>
      <div v-else-if="imagesError" class="alert alert-danger d-flex flex-wrap align-items-center justify-content-between gap-2">
        <span role="alert">{{ imagesError }}</span>
        <button type="button" class="btn btn-outline-danger btn-sm" @click="loadImages">Повторить</button>
      </div>
      <p v-else-if="!images.length" class="text-muted mb-0">
        {{ imageQuery ? 'По этому запросу документы не найдены.' : 'В заведении пока нет загруженных документов.' }}
      </p>
      <ul v-else class="list-group shadow-sm">
        <li v-for="item in images" :key="item.id" class="list-group-item p-3">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div class="document-summary">
              <h2 class="h5 mb-2">
                <router-link
                  class="document-preview"
                  :to="{ name: 'CertificateInfo', params: { imageId: item.id } }"
                >
                  {{ item.textPreview || 'Грамота № ' + item.id }}
                </router-link>
              </h2>
              <div class="d-flex flex-wrap align-items-center gap-2 text-muted small">
                <span v-if="item.username">Автор: {{ item.username }}</span>
                <time v-if="item.creationDate" :datetime="item.creationDate">{{ formatDate(item.creationDate) }}</time>
                <span class="recognition-status" :data-status="item.status">
                  {{ recognitionLabels[item.status] || item.status }}
                </span>
                <span v-if="item.textPreview">Грамота № {{ item.id }}</span>
              </div>
            </div>
          </div>
        </li>
      </ul>

      <nav
        v-if="!isLoadingImages && !imagesError && (imagePage > 0 || imagesHasNext)"
        class="d-flex flex-wrap align-items-center justify-content-center gap-3 mt-4"
        aria-label="Страницы документов заведения"
      >
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          :disabled="isLoadingImages || imagePage === 0"
          @click="goToImagePage(imagePage - 1)"
        >
          Назад
        </button>
        <span class="text-muted small">Страница {{ imagePage + 1 }}</span>
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          :disabled="isLoadingImages || !imagesHasNext"
          @click="goToImagePage(imagePage + 1)"
        >
          Вперёд
        </button>
      </nav>
    </section>
  </main>
</template>

<script>
import api from '@/api/axios';
import { getCachedUser } from '@/api/auth';
import { recognitionLabels } from '@/api/recognition';
import {
  getPasswordRules,
  validateEmail,
  validatePassword,
  validateUsername
} from '@/api/validation';
import HeaderForPage from '@/components/HeaderForPages.vue';

const PAGE_SIZE = 20;
const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'UTC' });

export default {
  name: 'AdminPanel',
  components: { HeaderForPage },
  data() {
    return {
      recognitionLabels,
      activeTab: 'users',
      users: [],
      isLoadingUsers: true,
      usersError: '',
      usersActionError: '',
      usersActionMessage: '',
      updatingUserId: null,
      unlinkingUserId: null,
      confirmUnlinkId: null,

      newUser: {
        username: '',
        email: '',
        password: '',
        role: 'USER'
      },
      showPassword: false,
      isCreatingUser: false,
      createError: '',
      createMessage: '',
      formErrors: {
        username: '',
        email: '',
        password: ''
      },

      images: [],
      imagePage: 0,
      imagesHasNext: false,
      imageQueryInput: '',
      imageQuery: '',
      isLoadingImages: false,
      imagesLoadedOnce: false,
      imagesError: ''
    };
  },
  computed: {
    currentUser() {
      return getCachedUser();
    },
    institutionName() {
      return this.currentUser?.institution || this.users.find((u) => u.institution)?.institution || '';
    },
    passwordRules() {
      return getPasswordRules(this.newUser.password);
    }
  },
  methods: {
    isCurrentUser(user) {
      if (!this.currentUser) return false;
      if (this.currentUser.id != null && user.id != null) {
        return this.currentUser.id === user.id;
      }
      return Boolean(this.currentUser.username && user.username === this.currentUser.username);
    },
    formatDate(value) {
      if (!value) return '';
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
    },
    async loadUsers() {
      this.isLoadingUsers = true;
      this.usersError = '';
      try {
        const response = await api.get('/admin/users');
        this.users = Array.isArray(response.data) ? response.data : [];
      } catch (error) {
        if (error.response?.status === 403) {
          this.usersError = 'Недостаточно прав для просмотра сотрудников заведения.';
        } else {
          this.usersError = 'Не удалось загрузить список сотрудников.';
        }
      } finally {
        this.isLoadingUsers = false;
      }
    },
    validateCreateForm() {
      this.formErrors = {
        username: validateUsername(this.newUser.username),
        email: validateEmail(this.newUser.email),
        password: validatePassword(this.newUser.password)
      };
      return !this.formErrors.username && !this.formErrors.email && !this.formErrors.password;
    },
    async handleCreateUser() {
      this.createError = '';
      this.createMessage = '';
      if (!this.validateCreateForm()) return;

      this.isCreatingUser = true;
      try {
        await api.post('/admin/users', {
          username: this.newUser.username.trim(),
          email: this.newUser.email.trim(),
          password: this.newUser.password,
          role: this.newUser.role
        });
        this.createMessage = `Сотрудник «${this.newUser.username.trim()}» добавлен.`;
        this.newUser = { username: '', email: '', password: '', role: 'USER' };
        this.formErrors = { username: '', email: '', password: '' };
        await this.loadUsers();
      } catch (error) {
        if (error.response?.status === 409) {
          this.createError = 'Пользователь с таким именем или почтой уже существует.';
        } else if (error.response?.status === 400) {
          this.createError = error.response?.data?.message || 'Проверьте корректность данных сотрудника.';
        } else if (error.response?.status === 403) {
          this.createError = 'Недостаточно прав для добавления сотрудника.';
        } else {
          this.createError = 'Не удалось добавить сотрудника. Попробуйте позже.';
        }
      } finally {
        this.isCreatingUser = false;
      }
    },
    async changeUserRole(user, nextRole) {
      if (this.isCurrentUser(user) || user.role === nextRole) return;
      this.usersActionError = '';
      this.usersActionMessage = '';
      this.updatingUserId = user.id;
      try {
        await api.patch(`/admin/users/${user.id}/role`, { role: nextRole });
        user.role = nextRole;
        this.usersActionMessage = `Роль пользователя «${user.username}» изменена на ${nextRole}.`;
      } catch (error) {
        if (error.response?.status === 400 || error.response?.status === 403) {
          this.usersActionError = error.response?.data?.message || 'Нельзя изменить роль этого пользователя.';
        } else {
          this.usersActionError = 'Не удалось изменить роль пользователя.';
        }
      } finally {
        this.updatingUserId = null;
      }
    },
    async unlinkUser(user) {
      if (this.isCurrentUser(user)) return;
      this.usersActionError = '';
      this.usersActionMessage = '';
      this.unlinkingUserId = user.id;
      try {
        await api.delete(`/admin/users/${user.id}/institution`);
        this.users = this.users.filter((item) => item.id !== user.id);
        this.confirmUnlinkId = null;
        this.usersActionMessage = `Пользователь «${user.username}» отвязан от заведения.`;
      } catch (error) {
        this.usersActionError = error.response?.data?.message || 'Не удалось отвязать пользователя от заведения.';
      } finally {
        this.unlinkingUserId = null;
      }
    },
    switchToImagesTab() {
      this.activeTab = 'images';
      if (!this.imagesLoadedOnce) {
        this.loadImages();
      }
    },
    async loadImages() {
      this.isLoadingImages = true;
      this.imagesError = '';
      try {
        const params = { page: this.imagePage, size: PAGE_SIZE };
        if (this.imageQuery) {
          params.q = this.imageQuery;
        }
        const response = await api.get('/admin/images', { params });
        const data = response.data || {};
        this.images = Array.isArray(data.items) ? data.items : [];
        this.imagesHasNext = Boolean(data.hasNext);
        if (typeof data.page === 'number') {
          this.imagePage = data.page;
        }
        this.imagesLoadedOnce = true;
      } catch (error) {
        if (error.response?.status === 403) {
          this.imagesError = 'Недостаточно прав для просмотра документов заведения.';
        } else {
          this.imagesError = 'Не удалось загрузить документы заведения.';
        }
      } finally {
        this.isLoadingImages = false;
      }
    },
    searchImages() {
      this.imageQuery = this.imageQueryInput.trim();
      this.imagePage = 0;
      this.loadImages();
    },
    clearImageSearch() {
      this.imageQueryInput = '';
      this.imageQuery = '';
      this.imagePage = 0;
      this.loadImages();
    },
    goToImagePage(page) {
      if (page < 0) return;
      this.imagePage = page;
      this.loadImages();
    }
  },
  mounted() {
    this.loadUsers();
  }
};
</script>

<style scoped>
.nav-tabs .nav-link {
  color: var(--archive-ink);
  font-weight: 600;
}

.nav-tabs .nav-link.active {
  background-color: var(--archive-surface);
  border-color: var(--archive-border) var(--archive-border) var(--archive-surface);
  color: var(--archive-accent);
}

.role-select {
  min-width: 6.5rem;
}

.search-input {
  flex: 1 1 18rem;
}

.document-summary {
  flex: 1 1 20rem;
  min-width: 0;
}

.document-preview {
  color: var(--archive-ink);
  text-decoration: none;
  overflow-wrap: anywhere;
}

.document-preview:hover {
  color: var(--archive-accent);
  text-decoration: underline;
}

.password-rules-list {
  font-size: 0.85rem;
  color: var(--archive-muted);
  padding-left: 1.2rem;
}

.password-rules-list li.rule-valid {
  color: #275138;
  font-weight: 600;
}
</style>
