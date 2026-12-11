<template>
  <div class="cesium-coordinates">
    <template v-if="mouse.longitude && mouse.latitude">
      <span class="item">
        <span class="label">经纬度</span>
        <span class="value"
          >E {{ mouse.longitude }}° N {{ mouse.latitude }}°</span
        >
      </span>
      <span class="divider" />
    </template>

    <div class="view-group">
      <span class="group-label">地图视角</span>

      <!-- 宽屏完整展示 -->
      <div class="view-detail">
        <span class="item">
          <span class="label">方位角</span>
          <span class="value">{{ camera.heading }}</span>
        </span>
        <span class="item">
          <span class="label">俯仰角</span>
          <span class="value">{{ camera.pitch }}</span>
        </span>
        <span class="item roll-item">
          <span class="label">滚转角</span>
          <span class="value">{{ camera.roll }}</span>
        </span>
      </div>

      <!-- 窄屏紧凑折叠，悬停显示完整名称 -->
      <el-tooltip effect="light" placement="top" :content="viewTooltip">
        <span class="view-compact value">
          {{ camera.heading }} / {{ camera.pitch }} / {{ camera.roll }}
        </span>
      </el-tooltip>
    </div>

    <span class="divider" />

    <span class="item">
      <span class="label">相机高度</span>
      <span class="value">{{ camera.height }}</span>
    </span>
    <span class="divider" />
  </div>
</template>

<script setup name="CesiumCoordinates">
import { reactive, computed, watch, inject, onBeforeUnmount } from "vue";
import Cesium from "cesium";

const getViewer = inject("getViewer");
const getViewerCreated = inject("getViewerCreated");

const mouse = reactive({
  longitude: "",
  latitude: "",
});

const camera = reactive({
  height: "0.0 m",
  heading: "0.00°",
  pitch: "-90.00°",
  roll: "0.00°",
});

let handler = null;
let removeCameraChanged = null;

const viewerCreated = computed(() =>
  typeof getViewerCreated === "function" ? getViewerCreated() : false,
);

const viewTooltip = computed(
  () =>
    `方位角 ${camera.heading} · 俯仰角 ${camera.pitch} · 滚转角 ${camera.roll}`,
);

function formatDistance(d) {
  return d >= 1000 ? (d / 1000).toFixed(3) + " km" : d.toFixed(1) + " m";
}

function updateCameraInfo(viewer) {
  if (!viewer || viewer.isDestroyed()) return;
  const cam = viewer.camera;
  const cartographic = cam.positionCartographic;
  if (cartographic) {
    camera.height = formatDistance(cartographic.height);
  }
  camera.heading = Cesium.Math.toDegrees(cam.heading).toFixed(2) + "°";
  camera.pitch = Cesium.Math.toDegrees(cam.pitch).toFixed(2) + "°";
  camera.roll = Cesium.Math.toDegrees(cam.roll).toFixed(2) + "°";
}

function cleanup() {
  if (handler) {
    handler.removeInputAction(Cesium.ScreenSpaceEventType.MOUSE_MOVE);
    handler.destroy();
    handler = null;
  }
  if (removeCameraChanged) {
    removeCameraChanged();
    removeCameraChanged = null;
  }
}

function init() {
  cleanup();
  const viewer = typeof getViewer === "function" ? getViewer() : null;
  if (!viewer || viewer.isDestroyed()) return;

  updateCameraInfo(viewer);
  removeCameraChanged = viewer.camera.changed.addEventListener(() => {
    updateCameraInfo(viewer);
  });

  handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  handler.setInputAction((movement) => {
    if (viewer.isDestroyed()) return;
    const ray = viewer.camera.getPickRay(movement.endPosition);
    let cartesian = ray
      ? viewer.scene.globe.pick(ray, viewer.scene)
      : undefined;
    if (!Cesium.defined(cartesian)) {
      cartesian = viewer.camera.pickEllipsoid(
        movement.endPosition,
        viewer.scene.globe.ellipsoid,
      );
    }

    if (Cesium.defined(cartesian)) {
      const cartographic =
        viewer.scene.globe.ellipsoid.cartesianToCartographic(cartesian);
      mouse.longitude = Cesium.Math.toDegrees(cartographic.longitude).toFixed(
        6,
      );
      mouse.latitude = Cesium.Math.toDegrees(cartographic.latitude).toFixed(6);
    }
    updateCameraInfo(viewer);
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);
}

watch(
  viewerCreated,
  (val) => {
    if (val && !handler) {
      init();
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  cleanup();
});
</script>

<style lang="scss" scoped>
.cesium-coordinates {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 11px;
  color: #4a5a6a;
  font-family: Consolas, Monaco, "Microsoft YaHei", sans-serif;

  .view-group {
    display: inline-flex;
    align-items: center;
    gap: 8px;

    .group-label {
      color: #475569;
      font-weight: 600;
      font-family: "Microsoft YaHei", sans-serif;
    }

    .view-detail {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }

    .view-compact {
      display: none;
      cursor: help;
      border-bottom: 1px dashed #cbd5e1;
    }
  }

  .item {
    display: inline-flex;
    align-items: center;
    gap: 4px;

    &.roll-item {
      .label {
        color: #94a3b8;
      }
      .value {
        color: #64748b;
        font-weight: 500;
      }
    }
  }

  .label {
    color: #7a8b9d;
    font-family: "Microsoft YaHei", sans-serif;
  }

  .value {
    color: #163a5f;
    font-weight: 600;
  }

  .divider {
    width: 1px;
    height: 12px;
    background: rgba(148, 163, 184, 0.55);
  }

  @media (max-width: 1365px) {
    .view-group {
      .view-detail {
        display: none;
      }
      .view-compact {
        display: inline-block;
      }
    }
  }
}
</style>
