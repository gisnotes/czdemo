<template>
  <div v-if="showScaleBar" class="cesium-scalebar">
    <div class="cesium-scalebar-label">{{ distanceLabel }}</div>
    <div
      class="cesium-scalebar-scale-bar"
      :style="{
        width: barWidth + 'px',
        left: (SCALE_BOX_WIDTH - barWidth - 2) / 2 + 'px',
      }"
    />
  </div>
</template>

<script setup name="CesiumScale">
import { ref, computed, watch, inject, onBeforeUnmount } from "vue";
import Cesium from "cesium";

const SCALE_BOX_WIDTH = 108;
const MAX_BAR_WIDTH = 90;
const THROTTLE_MS = 200;
const SCALE_DISTANCES = [
  0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000,
  20000, 50000, 100000, 200000, 500000, 1000000, 2000000, 5000000, 10000000,
  20000000, 50000000,
];

const props = defineProps({
  enabled: {
    type: Boolean,
    default: true,
  },
});

const getViewer = inject("getViewer");
const getViewerCreated = inject("getViewerCreated");

const distanceLabel = ref("");
const barWidth = ref(0);

// 预分配复用对象，避免高频拾取产生临时 GC 对象
const scratchLeftC2 = new Cesium.Cartesian2();
const scratchRightC2 = new Cesium.Cartesian2();
const scratchLeftRay = new Cesium.Ray();
const scratchRightRay = new Cesium.Ray();
const scratchLeftCartesian = new Cesium.Cartesian3();
const scratchRightCartesian = new Cesium.Cartesian3();
const scratchLeftCarto = new Cesium.Cartographic();
const scratchRightCarto = new Cesium.Cartographic();

let removeChangedListener = null;
let removeMoveEndListener = null;
let resizeObserver = null;
let trailingTimer = null;
let lastUpdateTime = 0;
let canvasWidth = 0;
let canvasHeight = 0;
let geodesic = null;
let viewer = null;
let scene = null;
let globe = null;
let camera = null;

const viewerCreated = computed(() =>
  typeof getViewerCreated === "function" ? getViewerCreated() : false,
);

const showScaleBar = computed(
  () => props.enabled && barWidth.value > 0 && !!distanceLabel.value,
);

function updateCanvasSize() {
  if (!scene || !scene.canvas) return;
  canvasWidth = scene.canvas.clientWidth;
  canvasHeight = scene.canvas.clientHeight;
}

function estimatePixelDistance(verticalPixels) {
  if (!camera || !camera.frustum) return null;

  // 正交投影（2D / 正交模式）直接按视口宽度换算
  if (Cesium.defined(camera.frustum.width) && canvasWidth > 0) {
    return camera.frustum.width / canvasWidth;
  }

  // 透视投影按相机高度与垂直视场角估算
  if (!Cesium.defined(camera.frustum.fovy) || verticalPixels <= 0) {
    return null;
  }
  const cartographic = camera.positionCartographic;
  if (!Cesium.defined(cartographic) || cartographic.height < 1) {
    return null;
  }
  const h = cartographic.height;
  const halfAngle = Math.tan(camera.frustum.fovy / 2);
  const pixelSizeRadians = (2 * halfAngle) / verticalPixels;
  return h * pixelSizeRadians;
}

function formatDistanceLabel(d) {
  return d >= 1000 ? (d / 1000).toFixed(0) + " km" : d + " m";
}

function calculateScaleBar(pixelDistance) {
  if (!Number.isFinite(pixelDistance) || pixelDistance <= 0) {
    barWidth.value = 0;
    distanceLabel.value = "";
    return;
  }

  let distance;
  for (
    let i = SCALE_DISTANCES.length - 1;
    !Cesium.defined(distance) && i >= 0;
    --i
  ) {
    if (SCALE_DISTANCES[i] / pixelDistance < MAX_BAR_WIDTH) {
      distance = SCALE_DISTANCES[i];
    }
  }
  if (Cesium.defined(distance)) {
    barWidth.value = Math.floor(distance / pixelDistance);
    distanceLabel.value = formatDistanceLabel(distance);
  } else {
    barWidth.value = 0;
    distanceLabel.value = "";
  }
}

function updateScaleBar() {
  if (!viewer || viewer.isDestroyed()) return;
  if (!props.enabled) {
    barWidth.value = 0;
    distanceLabel.value = "";
    return;
  }

  if (!canvasWidth || !canvasHeight) {
    updateCanvasSize();
  }
  if (!canvasWidth || !canvasHeight) return;

  lastUpdateTime = Cesium.getTimestamp();

  const width = canvasWidth;
  const height = canvasHeight;
  const centerX = (width / 2) | 0;
  const centerY = (height / 2) | 0;

  let pixelDistance = null;

  scratchLeftC2.x = centerX;
  scratchLeftC2.y = centerY;
  scratchRightC2.x = centerX + 1;
  scratchRightC2.y = centerY;

  const leftRay = camera.getPickRay(scratchLeftC2, scratchLeftRay);
  const rightRay = camera.getPickRay(scratchRightC2, scratchRightRay);

  // 优先使用地形拾取（globe.pick）
  let leftPos = leftRay
    ? globe.pick(leftRay, scene, scratchLeftCartesian)
    : undefined;
  let rightPos = rightRay
    ? globe.pick(rightRay, scene, scratchRightCartesian)
    : undefined;

  // 若地形拾取失败，回退至椭球拾取
  if (!Cesium.defined(leftPos) || !Cesium.defined(rightPos)) {
    leftPos = camera.pickEllipsoid(
      scratchLeftC2,
      globe.ellipsoid,
      scratchLeftCartesian,
    );
    rightPos = camera.pickEllipsoid(
      scratchRightC2,
      globe.ellipsoid,
      scratchRightCartesian,
    );
  }

  // 若拾取成功，使用大地测地线计算相邻像素的实际地面距离
  if (Cesium.defined(leftPos) && Cesium.defined(rightPos)) {
    const leftCarto = globe.ellipsoid.cartesianToCartographic(
      leftPos,
      scratchLeftCarto,
    );
    const rightCarto = globe.ellipsoid.cartesianToCartographic(
      rightPos,
      scratchRightCarto,
    );
    geodesic.setEndPoints(leftCarto, rightCarto);
    pixelDistance = geodesic.surfaceDistance;
  }

  // 若拾取失败，使用视锥体估算
  if (!Number.isFinite(pixelDistance) || pixelDistance <= 0) {
    pixelDistance = estimatePixelDistance(height);
  }

  calculateScaleBar(pixelDistance);
}

function clearTrailingTimer() {
  if (trailingTimer !== null) {
    clearTimeout(trailingTimer);
    trailingTimer = null;
  }
}

function scheduleScaleBarUpdate() {
  if (!props.enabled) return;
  const now = Cesium.getTimestamp();
  const elapsed = now - lastUpdateTime;

  if (elapsed >= THROTTLE_MS) {
    clearTrailingTimer();
    updateScaleBar();
  } else if (trailingTimer === null) {
    trailingTimer = setTimeout(() => {
      trailingTimer = null;
      updateScaleBar();
    }, THROTTLE_MS - elapsed);
  }
}

function handleCameraMoveEnd() {
  clearTrailingTimer();
  updateScaleBar();
}

function handleResize() {
  updateCanvasSize();
  updateScaleBar();
}

function cleanup() {
  clearTrailingTimer();
  if (removeChangedListener) {
    removeChangedListener();
    removeChangedListener = null;
  }
  if (removeMoveEndListener) {
    removeMoveEndListener();
    removeMoveEndListener = null;
  }
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  window.removeEventListener("resize", handleResize);
  viewer = null;
  scene = null;
  globe = null;
  camera = null;
  geodesic = null;
}

function init() {
  cleanup();
  viewer = typeof getViewer === "function" ? getViewer() : null;
  if (!viewer || viewer.isDestroyed()) return;

  scene = viewer.scene;
  globe = scene.globe;
  camera = scene.camera;
  geodesic = new Cesium.EllipsoidGeodesic();

  updateCanvasSize();
  if (typeof ResizeObserver !== "undefined" && scene.canvas) {
    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(scene.canvas);
  } else {
    window.addEventListener("resize", handleResize);
  }

  updateScaleBar();
  removeChangedListener = camera.changed.addEventListener(scheduleScaleBarUpdate);
  removeMoveEndListener = camera.moveEnd.addEventListener(handleCameraMoveEnd);
}

watch(
  viewerCreated,
  (val) => {
    if (val) {
      init();
    }
  },
  { immediate: true },
);

watch(
  () => props.enabled,
  (val) => {
    if (val) {
      updateScaleBar();
    } else {
      clearTrailingTimer();
      barWidth.value = 0;
      distanceLabel.value = "";
    }
  },
);

onBeforeUnmount(() => {
  cleanup();
});
</script>

<style lang="scss" scoped>
.cesium-scalebar {
  position: relative;
  height: 28px;
  width: 108px;
  font-size: 11px;

  &-label {
    display: inline-block;
    width: 108px;
    line-height: 16px;
    text-align: center;
    color: #163a5f;
    font-weight: 600;
    font-family: Consolas, Monaco, sans-serif;
  }

  &-scale-bar {
    position: absolute;
    top: 16px;
    height: 6px;
    border: 1.5px solid #1890ff;
    border-top: none;
    border-radius: 0 0 2px 2px;
  }
}
</style>
