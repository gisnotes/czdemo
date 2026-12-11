/**
 * 菜单路由配置中心
 * 目录规范：
 * - 一级目录对应 src/views/cesium/<一级目录>/（component: 'Layout'）
 * - 若存在二级分类目录（包含三级子菜单），中间层路由设置 component: 'ParentView'
 * - 最终示例页面统一命名为对应目录下的 index.vue，例如 component: 'cesium/simple/globe-color/index'
 */
export const menuRoutes = [
  {
    name: 'SimpleExample',
    path: '/simple',
    hidden: false,
    redirect: 'noRedirect',
    component: 'Layout',
    alwaysShow: true,
    meta: {
      title: '简单示例',
      icon: 'guide',
      noCache: false,
      link: null
    },
    children: [
      {
        name: 'GlobeColor',
        path: 'globe-color',
        hidden: false,
        component: 'cesium/simple/globe-color/index',
        meta: {
          title: '更改地球颜色',
          icon: 'international',
          noCache: false,
          link: null
        }
      },
      {
        name: 'CommonIssues',
        path: 'common-issues',
        hidden: false,
        component: 'cesium/simple/common-issues/index',
        meta: {
          title: '入门常见问题汇总',
          icon: 'question',
          noCache: false,
          link: null
        }
      },
      {
        name: 'PolylineArcType',
        path: 'polyline-arctype',
        hidden: false,
        component: 'cesium/simple/polyline-arctype/index',
        meta: {
          title: 'Polyline 弧段类型',
          icon: 'guide',
          noCache: false,
          link: null
        }
      },
      {
        name: 'GroundPolyline',
        path: 'ground-polyline',
        hidden: false,
        component: 'cesium/simple/ground-polyline/index',
        meta: {
          title: '贴地线实现方案',
          icon: 'component',
          noCache: false,
          link: null
        }
      },
      {
        name: 'TerrainBuilderDoc',
        path: 'terrain-builder',
        hidden: false,
        component: 'cesium/simple/terrain-builder/index',
        meta: {
          title: '地形切片与发布指南',
          icon: 'documentation',
          noCache: false,
          link: null
        }
      },
      {
        name: 'EagleEye',
        path: 'eagle-eye',
        hidden: false,
        component: 'cesium/simple/eagle-eye/index',
        meta: {
          title: '鹰眼导航地图',
          icon: 'eye-open',
          noCache: false,
          link: null
        }
      },
      {
        name: 'CommonControls',
        path: 'common-controls',
        hidden: false,
        component: 'cesium/simple/common-controls/index',
        meta: {
          title: '常见控件',
          icon: 'tool',
          noCache: false,
          link: null
        }
      }
    ]
  },
  {
    name: 'Material',
    path: '/material',
    hidden: false,
    redirect: 'noRedirect',
    component: 'Layout',
    alwaysShow: true,
    meta: {
      title: '材质与纹理',
      icon: 'color',
      noCache: false,
      link: null
    },
    children: [
      {
        name: 'MaterialGallery',
        path: 'material-gallery',
        hidden: false,
        component: 'cesium/material/material-gallery/index',
        meta: {
          title: '常用材质一览',
          icon: 'color',
          noCache: false,
          link: null
        }
      },
      {
        name: 'DynamicCanvasMaterial',
        path: 'dynamic-canvas-material',
        hidden: false,
        component: 'cesium/material/dynamic-canvas-material/index',
        meta: {
          title: 'Canvas动态纹理(流动箭头)',
          icon: 'guide',
          noCache: false,
          link: null
        }
      },
      {
        name: 'GlobeMaterial',
        path: 'globe-material',
        hidden: false,
        component: 'cesium/material/globe-material/index',
        meta: {
          title: '地球材质（官）',
          icon: 'build',
          noCache: false,
          link: null
        }
      }
    ]
  },
  {
    name: 'GaussianSplatting',
    path: '/gaussian-splatting',
    hidden: false,
    redirect: 'noRedirect',
    component: 'Layout',
    alwaysShow: true,
    meta: {
      title: '高斯泼溅',
      icon: 'component',
      noCache: false,
      link: null
    },
    children: [
      {
        name: 'ITwinGaussianSplats',
        path: 'itwin-gaussian-splats',
        hidden: false,
        component: 'cesium/gaussian-splatting/itwin-gaussian-splats/index',
        meta: {
          title: 'iTwin 高斯泼溅（官）',
          icon: 'eye-open',
          noCache: false,
          link: null
        }
      }
    ]
  }
]

export default menuRoutes
