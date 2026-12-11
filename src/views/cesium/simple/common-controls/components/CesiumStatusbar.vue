<template>
  <div class="cesium-statusbar">
    <div class="left">
      <span class="credit-note">{{ creditText }}</span>
    </div>
    <div class="right">
      <CesiumCoordinates />
      <CesiumScale />
    </div>
  </div>
</template>

<script setup name="CesiumStatusbar">
import CesiumCoordinates from "./CesiumCoordinates.vue";
import CesiumScale from "./CesiumScale.vue";

defineProps({
  creditText: {
    type: String,
    default: "天地图 · WGS84 / Web Mercator",
  },
});
</script>

<style lang="scss" scoped>
.cesium-statusbar {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 28px;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(12px);
  border-top: 1px solid rgba(226, 232, 240, 0.92);
  box-shadow: 0 -2px 10px rgba(15, 35, 66, 0.08);
  user-select: none;

  .left,
  .right {
    display: flex;
    align-items: center;
    height: 100%;
    color: #4a5a6a;
    font-size: 11px;
    white-space: nowrap;
    overflow: hidden;
  }

  .left {
    .credit-note {
      font-size: 11px;
      color: #64748b;
      letter-spacing: 0.2px;
    }
  }

  .right {
    gap: 4px;
  }
}
</style>
