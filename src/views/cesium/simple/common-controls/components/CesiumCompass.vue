<template>
  <div
    ref="compassRef"
    :class="['cesium-compass', { dragging: isDragging }]"
    role="button"
    tabindex="0"
    :title="compassTitle"
    :aria-label="compassTitle"
    @mousedown.left.prevent="onMouseDown"
    @click="onClick"
    @keydown.enter.space.prevent="resetNorth"
  >
    <div
      class="compass-dial"
      :style="{ transform: `rotate(${-headingDeg}deg)` }"
    >
      <svg
        class="compass-svg"
        viewBox="0 0 40 40"
        width="38"
        height="38"
        aria-hidden="true"
      >
        <circle
          cx="20"
          cy="20"
          r="17.5"
          fill="none"
          stroke="rgba(148, 163, 184, 0.38)"
          stroke-width="1"
        />
        <line
          x1="20"
          y1="2.5"
          x2="20"
          y2="5"
          stroke="#ef4444"
          stroke-width="1.4"
          stroke-linecap="round"
        />
        <line
          x1="37.5"
          y1="20"
          x2="35"
          y2="20"
          stroke="#94a3b8"
          stroke-width="1.2"
          stroke-linecap="round"
        />
        <line
          x1="20"
          y1="37.5"
          x2="20"
          y2="35"
          stroke="#94a3b8"
          stroke-width="1.2"
          stroke-linecap="round"
        />
        <line
          x1="2.5"
          y1="20"
          x2="5"
          y2="20"
          stroke="#94a3b8"
          stroke-width="1.2"
          stroke-linecap="round"
        />
        <text
          x="20"
          y="11"
          text-anchor="middle"
          font-size="7"
          font-weight="700"
          fill="#ef4444"
        >
          N
        </text>
        <polygon points="20,12 23.8,20.5 20,18.8 16.2,20.5" fill="#ef4444" />
        <polygon points="20,31 23.8,20.5 20,22.2 16.2,20.5" fill="#94a3b8" />
        <circle cx="20" cy="20.5" r="1.8" fill="#475569" />
      </svg>
    </div>
  </div>
</template>

<script setup name="CesiumCompass">
import { ref, computed, watch, inject, onBeforeUnmount } from "vue";
import Cesium from "cesium";

const props = defineProps({
  viewerReady: {
    type: Boolean,
    default: undefined,
  },
  getViewer: {
    type: Function,
    default: null,
  },
});

const injectedGetViewer = inject("getViewer", null);
const injectedGetViewerCreated = inject("getViewerCreated", null);

const compassRef = ref(null);
const headingDeg = ref(0);
const isDragging = ref(false);

let removePostRender = null;
let dragState = null;
let suppressNextClick = false;

const resolvedViewerReady = computed(() => {
  if (props.viewerReady !== undefined) {
    return props.viewerReady;
  }
  return typeof injectedGetViewerCreated === "function"
    ? injectedGetViewerCreated()
    : false;
});

function resolveViewer() {
  if (typeof props.getViewer === "function") {
    return props.getViewer();
  }
  if (typeof injectedGetViewer === "function") {
    return injectedGetViewer();
  }
  return null;
}

const compassTitle = computed(() => {
  const deg = Math.round(((headingDeg.value % 360) + 360) % 360);
  return deg === 0
    ? "正北方向（拖拽旋转视角，点击复位）"
    : `拖拽旋转视角，点击指北（当前偏航 ${deg}°）`;
});

function unbindViewer() {
  if (removePostRender) {
    removePostRender();
    removePostRender = null;
  }
}

function bindViewer() {
  unbindViewer();
  const viewer = resolveViewer();
  if (!viewer || viewer.isDestroyed()) return;

  const updateHeading = () => {
    if (viewer.isDestroyed()) return;
    const deg = Cesium.Math.toDegrees(viewer.camera.heading);
    if (Math.abs(deg - headingDeg.value) > 0.2) {
      headingDeg.value = deg;
    }
  };

  updateHeading();
  removePostRender = viewer.scene.postRender.addEventListener(updateHeading);
}

watch(
  resolvedViewerReady,
  (ready) => {
    if (ready) {
      bindViewer();
    }
  },
  { immediate: true },
);

function onMouseMove(e) {
  const viewer = resolveViewer();
  if (!dragState || !viewer || viewer.isDestroyed()) return;

  const dx = e.clientX - dragState.startClientX;
  const dy = e.clientY - dragState.startClientY;
  if (!dragState.hasDragged && Math.hypot(dx, dy) < 3) {
    return;
  }
  dragState.hasDragged = true;

  const currentAngle = Math.atan2(
    e.clientY - dragState.centerY,
    e.clientX - dragState.centerX,
  );
  const deltaAngle = currentAngle - dragState.startPointerAngle;
  const newHeading = dragState.startHeading - deltaAngle;
  const camera = viewer.camera;

  if (dragState.targetCenter) {
    camera.lookAt(
      dragState.targetCenter,
      new Cesium.HeadingPitchRange(newHeading, dragState.pitch, dragState.range),
    );
    camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
  } else {
    camera.setView({
      destination: camera.positionWC,
      orientation: {
        heading: newHeading,
        pitch: dragState.pitch,
        roll: 0,
      },
    });
  }

  headingDeg.value = Cesium.Math.toDegrees(camera.heading);
}

function cleanupDragListeners() {
  isDragging.value = false;
  dragState = null;
  window.removeEventListener("mousemove", onMouseMove);
  window.removeEventListener("mouseup", onMouseUp);
}

function onMouseUp() {
  if (dragState && dragState.hasDragged) {
    suppressNextClick = true;
  }
  cleanupDragListeners();
}

function onMouseDown(e) {
  const viewer = resolveViewer();
  const el = compassRef.value;
  if (!viewer || viewer.isDestroyed() || !el) return;

  const rect = el.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const camera = viewer.camera;
  const canvas = viewer.scene.canvas;
  const centerPixel = new Cesium.Cartesian2(
    canvas.clientWidth / 2,
    canvas.clientHeight / 2,
  );
  const targetCenter = camera.pickEllipsoid(
    centerPixel,
    viewer.scene.globe.ellipsoid,
  );

  dragState = {
    centerX,
    centerY,
    startClientX: e.clientX,
    startClientY: e.clientY,
    startPointerAngle: Math.atan2(e.clientY - centerY, e.clientX - centerX),
    startHeading: camera.heading,
    pitch: camera.pitch,
    targetCenter,
    range: targetCenter
      ? Cesium.Cartesian3.distance(targetCenter, camera.positionWC)
      : 0,
    hasDragged: false,
  };

  isDragging.value = true;
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
}

function resetNorth() {
  const viewer = resolveViewer();
  if (!viewer || viewer.isDestroyed()) return;

  const camera = viewer.camera;
  const canvas = viewer.scene.canvas;
  const centerPixel = new Cesium.Cartesian2(
    canvas.clientWidth / 2,
    canvas.clientHeight / 2,
  );
  const center = camera.pickEllipsoid(
    centerPixel,
    viewer.scene.globe.ellipsoid,
  );

  if (center) {
    const range = Cesium.Cartesian3.distance(center, camera.positionWC);
    camera.flyToBoundingSphere(new Cesium.BoundingSphere(center, 0), {
      offset: new Cesium.HeadingPitchRange(0, camera.pitch, range),
      duration: 0.45,
    });
    return;
  }

  camera.flyTo({
    destination: camera.positionWC.clone(),
    orientation: {
      heading: 0,
      pitch: camera.pitch,
      roll: 0,
    },
    duration: 0.45,
  });
}

function onClick() {
  if (suppressNextClick) {
    suppressNextClick = false;
    return;
  }
  resetNorth();
}

onBeforeUnmount(() => {
  cleanupDragListeners();
  unbindViewer();
});
</script>

<style lang="scss" scoped>
.cesium-compass {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(226, 232, 240, 0.95);
  backdrop-filter: blur(12px);
  box-shadow: 0 4px 16px rgba(15, 35, 66, 0.14);
  cursor: grab;
  user-select: none;
  transition:
    background 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease;

  &:hover,
  &:focus-visible {
    background: rgba(236, 245, 255, 0.96);
    border-color: rgba(24, 144, 255, 0.55);
    box-shadow: 0 6px 18px rgba(24, 144, 255, 0.24);
    outline: none;
  }

  &.dragging {
    cursor: grabbing;
    border-color: #1890ff;
    box-shadow: 0 6px 20px rgba(24, 144, 255, 0.3);

    .compass-dial {
      transition: none;
    }
  }

  .compass-dial {
    width: 38px;
    height: 38px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.06s linear;
  }

  .compass-svg {
    display: block;
  }
}
</style>
