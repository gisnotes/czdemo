<template>
  <demo-box
    :extra-files="[
      './components/CesiumCompass.vue',
      './components/CesiumStatusbar.vue',
      './components/CesiumCoordinates.vue',
      './components/CesiumScale.vue',
      '@/utils/tianditu.js',
      {
        file: '@/utils/cesium.js',
        pick: ['createViewer', 'optimizeViewerQuality', 'DEFAULT_VIEWER_OPTIONS'],
      },
    ]"
  >
    <div class="cesium-page-container">
      <!-- 主三维视图容器（使用项目封装的 createViewer） -->
      <div ref="viewerContainerRef" class="viewer-container"></div>

      <!-- 左下角指北针控件 -->
      <div class="compass-floating">
        <CesiumCompass :viewer-ready="viewerReady" :get-viewer="getViewer" />
      </div>

      <!-- 底部状态栏（含坐标拾取、相机视角与动态比例尺） -->
      <CesiumStatusbar credit-text="天地图影像" />
    </div>
  </demo-box>
</template>

<script setup name="CommonControls">
import { ref, provide, onMounted, onBeforeUnmount } from "vue";
import Cesium from "cesium";
import { createViewer, optimizeViewerQuality } from "@/utils/cesium";
import Tianditu from "@/utils/tianditu";
import CesiumCompass from "./components/CesiumCompass.vue";
import CesiumStatusbar from "./components/CesiumStatusbar.vue";

const viewerContainerRef = ref(null);
const viewerReady = ref(false);

let viewer = null;
const tdt = new Tianditu();

function getViewer() {
  return viewer;
}

provide("getViewer", getViewer);
provide("getViewerCreated", () => viewerReady.value);

function init() {
  if (!viewerContainerRef.value) return;

  // 设置默认视图范围为中国范围
  Cesium.Camera.DEFAULT_VIEW_RECTANGLE = Cesium.Rectangle.fromDegrees(
    73.66,
    3.86,
    135.05,
    53.55,
  );

  // 初始化项目封装的 Cesium Viewer（禁用默认底图，改由天地图加载）
  viewer = createViewer(viewerContainerRef.value, {
    baseLayer: false,
  });
  optimizeViewerQuality(viewer);

  // 取消默认双击追踪行为
  viewer.cesiumWidget.screenSpaceEventHandler.removeInputAction(
    Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK,
  );

  // 加载天地图影像底图与中文注记图层
  const [baseLayer, labelLayer] = tdt.createLayerGroup("img");
  viewer.imageryLayers.add(baseLayer);
  viewer.imageryLayers.add(labelLayer);

  // 初始定位到中国范围
  viewer.camera.setView({
    destination: Cesium.Camera.DEFAULT_VIEW_RECTANGLE,
  });

  viewerReady.value = true;
}

onMounted(() => {
  init();
});

onBeforeUnmount(() => {
  viewerReady.value = false;
  if (viewer && !viewer.isDestroyed()) {
    viewer.destroy();
    viewer = null;
  }
});
</script>

<style lang="scss" scoped>
.viewer-container {
  width: 100%;
  height: 100%;
}

.compass-floating {
  position: absolute;
  left: 16px;
  bottom: 44px;
  z-index: 20;
}
</style>
