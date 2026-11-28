<template>
  <section class="card shadow-sm">
    <div class="card-body">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h2 class="h5 mb-0">Скан грамоты</h2>
        <div v-if="originalSrc && processedSrc" class="btn-group btn-group-sm" role="group" aria-label="Версия скана">
          <button
            type="button"
            class="btn"
            :class="!showProcessed ? 'btn-primary' : 'btn-outline-secondary'"
            :aria-pressed="!showProcessed"
            @click="chooseVersion(false)"
          >
            Исходный
          </button>
          <button
            type="button"
            class="btn"
            :class="showProcessed ? 'btn-primary' : 'btn-outline-secondary'"
            :aria-pressed="showProcessed"
            @click="chooseVersion(true)"
          >
            Обработанный
          </button>
        </div>
      </div>

      <div class="scan-toolbar d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3" role="toolbar" aria-label="Масштаб и поворот скана">
        <div class="d-flex flex-wrap align-items-center gap-2">
          <div class="btn-group btn-group-sm" role="group" aria-label="Масштаб">
            <button
              type="button"
              class="btn btn-outline-secondary"
              aria-label="Уменьшить"
              :disabled="zoom === 100"
              @click="changeZoom(zoom - 50)"
            >−</button>
            <span class="btn btn-outline-secondary disabled zoom-readout" role="status">{{ zoom }}%</span>
            <button
              type="button"
              class="btn btn-outline-secondary"
              aria-label="Увеличить"
              :disabled="zoom === 400"
              @click="changeZoom(zoom + 50)"
            >+</button>
          </div>
          <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="zoom === 100" @click="changeZoom(100)">
            Вписать
          </button>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <div class="btn-group btn-group-sm" role="group" aria-label="Поворот">
            <button type="button" class="btn btn-outline-secondary" aria-label="Повернуть влево" @click="rotate(-90)">
              ↺ 90°
            </button>
            <button type="button" class="btn btn-outline-secondary" aria-label="Повернуть вправо" @click="rotate(90)">
              ↻ 90°
            </button>
          </div>
          <button
            type="button"
            class="btn btn-sm"
            :class="isExpanded ? 'btn-primary' : 'btn-outline-secondary'"
            :aria-pressed="isExpanded"
            @click="isExpanded = !isExpanded"
          >
            {{ isExpanded ? 'Свернуть' : 'Развернуть' }}
          </button>
        </div>
      </div>

      <div
        ref="viewport"
        class="scan-viewport rounded"
        :class="{ zoomed: zoom > 100, dragging: drag, expanded: isExpanded }"
        role="region"
        aria-label="Просмотр скана"
        :tabindex="zoom > 100 ? 0 : undefined"
        @pointerdown="startDrag"
        @pointermove="moveDrag"
        @pointerup="endDrag"
        @pointercancel="endDrag"
        @lostpointercapture="endDrag"
        @wheel="onWheel"
      >
        <img
          :key="source"
          :src="source"
          :alt="showProcessed || !originalSrc ? 'Обработанный скан грамоты' : 'Исходный скан грамоты'"
          :style="{ width: imageWidth, transform: imageTransform }"
          draggable="false"
          @load="onImageLoad"
        >
      </div>
    </div>
  </section>
</template>

<script>
export default {
  name: 'ScanViewer',
  props: {
    originalSrc: { type: String, default: '' },
    processedSrc: { type: String, default: '' }
  },
  data() {
    return {
      showProcessed: false,
      zoom: 100,
      rotation: 0,
      isExpanded: false,
      aspectRatio: 1,
      drag: null
    };
  },
  computed: {
    source() {
      return (this.showProcessed ? this.processedSrc : this.originalSrc) || this.processedSrc || this.originalSrc;
    },
    imageWidth() {
      return 'min(' + this.zoom + '%, ' + (this.zoom * 0.6 * this.aspectRatio) + 'vh)';
    },
    imageTransform() {
      return this.rotation ? `rotate(${this.rotation}deg)` : undefined;
    }
  },
  methods: {
    onImageLoad({ target }) {
      if (target.naturalHeight) this.aspectRatio = target.naturalWidth / target.naturalHeight;
    },
    chooseVersion(showProcessed) {
      if (this.showProcessed === showProcessed) return;
      this.showProcessed = showProcessed;
      this.aspectRatio = 1;
      this.rotation = 0;
      this.changeZoom(100);
    },
    changeZoom(zoom) {
      const clamped = Math.min(400, Math.max(100, zoom));
      this.zoom = clamped;
      if (clamped === 100) this.$refs.viewport?.scrollTo(0, 0);
    },
    rotate(delta) {
      this.rotation = (this.rotation + delta + 360) % 360;
    },
    onWheel(event) {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      this.changeZoom(this.zoom + (event.deltaY < 0 ? 50 : -50));
    },
    startDrag(event) {
      if (this.zoom === 100 || event.pointerType !== 'mouse' || event.button !== 0 || event.target.tagName !== 'IMG') return;
      const viewport = event.currentTarget;
      viewport.setPointerCapture(event.pointerId);
      this.drag = { x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
      event.preventDefault();
    },
    moveDrag(event) {
      if (!this.drag) return;
      event.currentTarget.scrollLeft = this.drag.left + this.drag.x - event.clientX;
      event.currentTarget.scrollTop = this.drag.top + this.drag.y - event.clientY;
    },
    endDrag() {
      this.drag = null;
    }
  }
};
</script>

<style scoped>
.scan-viewport {
  max-height: 60vh;
  overflow: auto;
  padding: 0.75rem;
  border: 1px solid var(--archive-border);
  background: #f5f5ee;
}

.zoom-readout {
  min-width: 3.4rem;
  opacity: 1;
  color: var(--archive-ink);
}

.scan-viewport.expanded {
  max-height: 85vh;
}

.scan-viewport img {
  display: block;
  height: auto;
  margin-inline: auto;
}

.zoomed img {
  cursor: grab;
}

.dragging,
.dragging img {
  cursor: grabbing;
}
</style>
