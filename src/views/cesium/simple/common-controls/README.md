# 常见控件（Common Controls）

本示例展示了一个纯净的 Cesium 三维地图视图与常见辅助控件的 Vue 3（`<script setup>`）组合实现，底层主视图采用项目封装的 `createViewer` 与 `optimizeViewerQuality`，底图采用天地图 WMTS 影像及中文注记服务。

## 包含控件

1. **指北针控件（`CesiumCompass.vue`）**
   - 实时同步相机航向角（`viewer.camera.heading`）。
   - 支持鼠标按住拖拽围绕屏幕中心旋转视角，松开后自动解除锁定。
   - 支持点击或按 `Enter` / `Space` 键平滑飞回正北方向。

2. **底部状态栏（`CesiumStatusbar.vue`）**
   - 左侧展示底图来源说明。
   - 右侧组合展示坐标与视角信息（`CesiumCoordinates.vue`）和动态比例尺（`CesiumScale.vue`）。

3. **经纬度与视角信息（`CesiumCoordinates.vue`）**
   - 监听鼠标移动，优先通过地形拾取（`scene.globe.pick`）并在无交点时回退至椭球拾取（`camera.pickEllipsoid`），实时显示当前经纬度。
   - 实时展示相机方位角（Heading）、俯仰角（Pitch）、滚转角（Roll）与相机高度。

4. **动态比例尺（`CesiumScale.vue`）**
   - 基于屏幕中心相邻像素的大地测地线距离（`Cesium.EllipsoidGeodesic`）计算每像素实际地面距离（约 500ms 节流刷新），并在大视角无法拾取地面时自动使用相机 FOV 估算。
   - 根据预设刻度序列自适应计算比例尺条宽度与距离标签（`m` / `km`）。
