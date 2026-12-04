export const recognitionLabels = {
  PENDING: 'В очереди',
  PROCESSING: 'Распознаётся',
  DONE: 'Готово',
  FAILED: 'Ошибка распознавания'
};

export function isRecognitionActive(status) {
  return status === 'PENDING' || status === 'PROCESSING';
}
