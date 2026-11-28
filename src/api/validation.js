export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateUsername(username) {
  const value = typeof username === 'string' ? username.trim() : '';
  if (value.length < 3 || value.length > 50) {
    return 'Имя пользователя должно содержать от 3 до 50 символов.';
  }
  return '';
}

export function validateEmail(email) {
  const value = typeof email === 'string' ? email.trim() : '';
  if (!value || value.length > 255 || !EMAIL_REGEX.test(value)) {
    return 'Введите корректный адрес электронной почты (до 255 символов).';
  }
  return '';
}

export function validateInstitution(institution, { required = false } = {}) {
  const value = typeof institution === 'string' ? institution.trim() : '';
  if (!value) {
    return required ? 'Укажите название заведения (от 2 до 150 символов).' : '';
  }
  if (value.length < 2 || value.length > 150) {
    return 'Название заведения должно содержать от 2 до 150 символов.';
  }
  return '';
}

export function getPasswordRules(password) {
  const value = typeof password === 'string' ? password : '';
  return [
    {
      key: 'length',
      label: 'От 7 до 128 символов',
      valid: value.length >= 7 && value.length <= 128
    },
    {
      key: 'upper',
      label: 'Минимум 1 заглавная буква',
      valid: /[A-ZА-ЯЁ]/.test(value)
    },
    {
      key: 'lower',
      label: 'Минимум 1 строчная буква',
      valid: /[a-zа-яё]/.test(value)
    },
    {
      key: 'special',
      label: 'Минимум 1 спецсимвол (например, !@#$%^&*-_)',
      valid: /[^A-Za-zА-Яа-яЁё0-9\s]/.test(value)
    }
  ];
}

export function validatePassword(password) {
  if (getPasswordRules(password).some((rule) => !rule.valid)) {
    return 'Пароль не соответствует требованиям безопасности.';
  }
  return '';
}
