<template>
  <main class="auth-page">
    <div class="auth-layout">
      <section class="auth-brand" aria-labelledby="project-title">
        <span class="archive-mark" aria-hidden="true"></span>
        <div class="auth-intro">
          <h1 id="project-title">Расшифровка<br class="d-none d-md-inline"> казачьих грамот</h1>
          <p>Загружайте сканы, сверяйте расшифровку и сохраняйте результаты в личной галерее.</p>
        </div>
        <div class="archive-sheet" aria-hidden="true"></div>
      </section>

      <section class="auth-panel" aria-labelledby="auth-title">
        <h2 id="auth-title">{{ isLogin ? 'Вход' : 'Регистрация' }}</h2>
        <form :novalidate="!isLogin" @submit.prevent="handleSubmit">
          <fieldset :disabled="isSubmitting">
            <div class="mb-3">
              <label for="username" class="form-label">Имя пользователя</label>
              <input
                id="username"
                ref="username"
                v-model.trim="form.username"
                type="text"
                class="form-control"
                autocomplete="username"
                :class="{ 'is-invalid': usernameError }"
                :aria-invalid="Boolean(usernameError)"
                :aria-describedby="usernameError ? 'usernameError' : (!isLogin ? 'usernameHint' : undefined)"
                required
              >
              <p v-if="!isLogin && !usernameError" id="usernameHint" class="form-text mb-0">От 3 до 50 символов.</p>
              <p v-if="usernameError" id="usernameError" class="invalid-feedback" role="alert">{{ usernameError }}</p>
            </div>
            <div v-if="!isLogin" class="mb-3">
              <label for="email" class="form-label">Электронная почта</label>
              <input
                id="email"
                ref="email"
                v-model.trim="form.email"
                type="email"
                class="form-control"
                autocomplete="email"
                :class="{ 'is-invalid': emailError }"
                :aria-invalid="Boolean(emailError)"
                :aria-describedby="emailError ? 'emailError' : undefined"
                required
              >
              <p v-if="emailError" id="emailError" class="invalid-feedback" role="alert">{{ emailError }}</p>
            </div>
            <div v-if="!isLogin" class="mb-3">
              <div class="form-check">
                <input
                  id="isAdminRole"
                  class="form-check-input"
                  type="checkbox"
                  :checked="form.role === 'ADMIN'"
                  @change="form.role = $event.target.checked ? 'ADMIN' : 'USER'"
                >
                <label class="form-check-label" for="isAdminRole">
                  Администратор нового заведения
                </label>
              </div>
            </div>
            <div v-if="!isLogin" class="mb-3">
              <label for="institution" class="form-label">
                Название заведения
                <span v-if="form.role !== 'ADMIN'" class="text-muted fw-normal small">(необязательно)</span>
              </label>
              <input
                id="institution"
                ref="institution"
                v-model.trim="form.institution"
                type="text"
                class="form-control"
                :class="{ 'is-invalid': institutionError }"
                :aria-invalid="Boolean(institutionError)"
                :aria-describedby="institutionError ? 'institutionError' : 'institutionHint'"
                :required="form.role === 'ADMIN'"
              >
              <p v-if="!institutionError" id="institutionHint" class="form-text mb-0">
                От 2 до 150 символов{{ form.role === 'ADMIN' ? ', обязательно для администратора.' : '.' }}
              </p>
              <p v-if="institutionError" id="institutionError" class="invalid-feedback" role="alert">{{ institutionError }}</p>
            </div>
            <div class="mb-3">
              <label for="password" class="form-label">Пароль</label>
              <div class="input-group" :class="{ 'has-validation': !isLogin }">
                <input
                  id="password"
                  ref="password"
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  class="form-control"
                  :autocomplete="isLogin ? 'current-password' : 'new-password'"
                  :class="{ 'is-invalid': passwordError }"
                  :aria-invalid="Boolean(passwordError)"
                  :aria-describedby="passwordDescribedBy"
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
              <p v-if="passwordError" id="passwordError" class="invalid-feedback d-block" role="alert">
                {{ passwordError }}
              </p>
              <div v-if="!isLogin" id="passwordRequirements" class="password-rules mt-2">
                <p class="password-rules-title mb-1">Требования к паролю:</p>
                <ul class="password-rules-list mb-0">
                  <li
                    v-for="rule in passwordRules"
                    :key="rule.key"
                    :class="rule.valid ? 'rule-valid' : (registrationChecked ? 'rule-invalid' : 'rule-pending')"
                  >
                    <span aria-hidden="true">{{ rule.valid ? '✓' : '•' }}</span>
                    <span>{{ rule.label }}</span>
                  </li>
                </ul>
              </div>
            </div>
            <div v-if="!isLogin" class="mb-3">
              <label for="passwordConfirmation" class="form-label">Подтвердите пароль</label>
              <input
                id="passwordConfirmation"
                ref="passwordConfirmation"
                v-model="passwordConfirmation"
                type="password"
                class="form-control"
                autocomplete="new-password"
                :class="{ 'is-invalid': passwordMismatch }"
                :aria-invalid="passwordMismatch"
                :aria-describedby="passwordMismatch ? 'confirmationError' : undefined"
                required
              >
              <p v-if="passwordMismatch" id="confirmationError" class="invalid-feedback" role="alert">Пароли не совпадают.</p>
            </div>

            <p v-if="message" class="auth-feedback" :class="isError ? 'auth-error' : 'auth-success'" :role="isError ? 'alert' : 'status'">
              {{ message }}
            </p>

            <button type="submit" class="btn btn-primary w-100 mt-2">
              {{ submitLabel }}
            </button>
            <span v-if="isSubmitting" class="visually-hidden" role="status">{{ submitLabel }}</span>
          </fieldset>
        </form>

        <div class="auth-switch">
          <span>{{ isLogin ? 'Впервые здесь?' : 'Уже есть аккаунт?' }}</span>
          <button type="button" class="auth-switch-button" :disabled="isSubmitting" @click="toggleForm">
            {{ isLogin ? 'Создать аккаунт' : 'Войти в аккаунт' }}
          </button>
        </div>
      </section>
    </div>
  </main>
</template>

<script>
import api from '@/api/axios';
import { clearAuthSession, setAuthSession } from '@/api/auth';
import {
  getPasswordRules,
  validateEmail,
  validateInstitution,
  validatePassword,
  validateUsername
} from '@/api/validation';

export default {
  data() {
    return {
      isLogin: true,
      form: { username: '', email: '', institution: '', role: 'USER', password: '' },
      passwordConfirmation: '',
      showPassword: false,
      registrationChecked: false,
      isSubmitting: false,
      request: null,
      message: '',
      isError: false
    };
  },
  computed: {
    passwordRules() {
      return getPasswordRules(this.form.password);
    },
    usernameError() {
      if (this.isLogin || !this.registrationChecked) return '';
      return validateUsername(this.form.username);
    },
    emailError() {
      if (this.isLogin || !this.registrationChecked) return '';
      return validateEmail(this.form.email);
    },
    institutionError() {
      if (this.isLogin || !this.registrationChecked) return '';
      return validateInstitution(this.form.institution, { required: this.form.role === 'ADMIN' });
    },
    passwordError() {
      if (this.isLogin || !this.registrationChecked) return '';
      return validatePassword(this.form.password);
    },
    passwordDescribedBy() {
      if (this.isLogin) return undefined;
      return this.passwordError ? 'passwordError passwordRequirements' : 'passwordRequirements';
    },
    passwordMismatch() {
      return !this.isLogin && this.registrationChecked && this.form.password !== this.passwordConfirmation;
    },
    submitLabel() {
      if (this.isLogin) return this.isSubmitting ? 'Входим…' : 'Войти';
      return this.isSubmitting ? 'Создаём аккаунт…' : 'Зарегистрироваться';
    }
  },
  beforeUnmount() {
    this.request?.abort();
  },
  methods: {
    clearPasswords() {
      this.form.password = '';
      this.passwordConfirmation = '';
      this.showPassword = false;
      this.registrationChecked = false;
    },
    toggleForm() {
      if (this.isSubmitting) return;
      this.isLogin = !this.isLogin;
      this.message = '';
      this.isError = false;
      this.clearPasswords();
    },
    async handleSubmit() {
      if (this.isSubmitting) return;
      this.message = '';
      this.isError = false;

      if (!this.isLogin) {
        this.registrationChecked = true;
        if (this.usernameError) {
          this.$refs.username.focus();
          return;
        }
        if (this.emailError) {
          this.$refs.email.focus();
          return;
        }
        if (this.institutionError) {
          this.$refs.institution.focus();
          return;
        }
        if (this.passwordError) {
          this.$refs.password.focus();
          return;
        }
        if (this.passwordMismatch) {
          this.$refs.passwordConfirmation.focus();
          return;
        }
      }

      const { username, email, institution, role, password } = this.form;
      const payload = this.isLogin
        ? { username, password }
        : {
            username,
            email,
            password,
            role,
            ...(institution ? { institution } : {})
          };
      this.request = new AbortController();
      const { signal } = this.request;
      this.isSubmitting = true;
      if (this.isLogin) clearAuthSession();

      try {
        const { data } = await api.post(this.isLogin ? '/login' : '/register', payload, { signal, timeout: 15000 });
        if (signal.aborted) return;

        if (this.isLogin) {
          if (!data?.token) throw new Error('Missing login token');
          setAuthSession({
            token: data.token,
            username,
            role: data.role,
            institution: data.institution
          });
          await this.$router.push({ name: 'Upload' });
        } else {
          this.isLogin = true;
          this.form.email = '';
          this.form.institution = '';
          this.form.role = 'USER';
          this.clearPasswords();
          this.message = 'Аккаунт создан. Войдите с вашим паролем.';
        }
      } catch (error) {
        if (signal.aborted) return;
        this.isError = true;
        const status = error.response?.status;
        const serverMessage = error.response?.data?.message;
        if (this.isLogin && (status === 401 || status === 403)) {
          this.message = 'Неверное имя пользователя или пароль.';
        } else if (!this.isLogin && serverMessage === 'Username is already taken') {
          this.message = 'Это имя пользователя уже занято.';
        } else if (!this.isLogin && typeof serverMessage === 'string' && /email/i.test(serverMessage) && /(taken|exists|used)/i.test(serverMessage)) {
          this.message = 'Этот адрес электронной почты уже зарегистрирован.';
        } else if (!this.isLogin && status === 409 && role === 'ADMIN') {
          this.message = 'У этого заведения уже есть администратор.';
        } else if (!this.isLogin && status === 409) {
          this.message = serverMessage || 'Пользователь с такими данными уже существует.';
        } else if (!this.isLogin && status === 400 && typeof serverMessage === 'string' && serverMessage) {
          this.message = serverMessage;
        } else {
          this.message = this.isLogin
            ? 'Не удалось выполнить вход. Попробуйте ещё раз.'
            : 'Не удалось создать аккаунт. Проверьте данные и попробуйте ещё раз.';
        }
      } finally {
        this.isSubmitting = false;
      }
    }
  }
};
</script>

<style scoped>
.auth-page {
  display: grid;
  min-height: 100vh;
  min-height: 100svh;
  place-items: center;
  padding: clamp(1rem, 5vw, 4rem);
}

.auth-layout {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  width: min(100%, 65rem);
  overflow: hidden;
  border: 1px solid var(--archive-border);
  border-radius: 1.75rem;
  background: var(--archive-surface);
  box-shadow: 0 24px 70px #233e3020;
}

.auth-brand {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2rem;
  overflow: hidden;
  padding: clamp(1.75rem, 5vw, 4rem);
  background: radial-gradient(ellipse at 95% 95%, #40604d, transparent 68%), var(--archive-deep);
  color: #fff8e9;
}

.auth-brand .archive-mark {
  border-color: #e9d8ad75;
  color: #ebd9ae;
}

.auth-intro h1 {
  margin: 0 0 1.05rem;
  font-size: clamp(2.15rem, 4.5vw, 4rem);
  line-height: 1.04;
  color: inherit;
}

.auth-intro p {
  max-width: 26rem;
  margin: 0;
  color: #e0e7db;
}

.archive-sheet {
  position: relative;
  width: 7rem;
  height: 8.5rem;
  margin: 0.25rem 1rem 0.25rem auto;
  rotate: 9deg;
  border: 1px solid #ead9ae8c;
  border-radius: 0.4rem;
  background: #2f4b3d;
}

.archive-sheet::before,
.archive-sheet::after {
  position: absolute;
  content: '';
}

.archive-sheet::before {
  z-index: -1;
  inset: 0;
  rotate: -18deg;
  border: 1px solid #ead9ae70;
  border-radius: inherit;
  background: #385747;
}

.archive-sheet::after {
  inset: 1.5rem 1rem;
  background: repeating-linear-gradient(to bottom, #ead9ae90 0 1px, transparent 1px 0.85rem);
}

.auth-panel {
  align-self: center;
  padding: clamp(1.5rem, 5vw, 4rem);
}

.auth-panel h2 {
  margin-bottom: 1.65rem;
  font-size: clamp(1.9rem, 3vw, 2.65rem);
}

.auth-panel .form-control,
.auth-panel .btn {
  min-height: 2.9rem;
}

.auth-feedback {
  padding: 0.65rem 0.85rem;
  border-radius: 0.6rem;
}

.auth-error {
  background: #fbede8;
  color: #822e26;
}

.auth-success {
  background: #eaf3e9;
  color: #235231;
}

.auth-switch {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.45rem;
  margin-top: 1.4rem;
  padding-top: 1.1rem;
  border-top: 1px solid var(--archive-border);
  color: var(--archive-muted);
  font-size: 0.9rem;
}

.auth-switch-button {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--archive-accent);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.auth-switch-button:disabled {
  opacity: 0.55;
}

.password-rules {
  padding: 0.65rem 0.85rem;
  border: 1px solid var(--archive-border);
  border-radius: 0.6rem;
  background: #f5f5ee;
  font-size: 0.84rem;
}

.password-rules-title {
  font-weight: 600;
  color: var(--archive-ink);
}

.password-rules-list {
  padding-left: 0;
  list-style: none;
  display: grid;
  gap: 0.2rem;
}

.password-rules-list li {
  display: flex;
  align-items: baseline;
  gap: 0.45rem;
}

.rule-pending {
  color: var(--archive-muted);
}

.rule-valid {
  color: #235231;
  font-weight: 600;
}

.rule-invalid {
  color: #822e26;
}

@media (max-width: 767.98px) {
  .auth-layout {
    grid-template-columns: 1fr;
    max-width: 32rem;
  }

  .auth-brand {
    gap: 1rem;
  }

  .archive-sheet {
    display: none;
  }
}
</style>
