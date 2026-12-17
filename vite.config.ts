import { fileURLToPath, URL } from 'url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'

// 自动导入 vue 组件，无需手动 import
import AutoImport from 'unplugin-auto-import/vite'

// 按需加载 ant-design-vue 此组件无法处理非组件模块，如 message、notification
import Components from 'unplugin-vue-components/vite'
import { AntDesignVueResolver } from 'unplugin-vue-components/resolvers'
// vue i18n 处理
import VueI18n from '@intlify/unplugin-vue-i18n/vite'

// @ts-ignore
import { projectTitle } from './src/config'
import { antdvStyleDeps } from './src/utils/resolvers'

// const serverAddress = 'http://admin.breadj.com'
const serverAddress = 'http://127.0.0.1:9527'

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: serverAddress,
        changeOrigin: true,
        ws: true,
        timeout: 600000,
        proxyTimeout: 600000,
        rewrite: path => {
          return path.replace(/^\/api/, '')
        }
      }
    }
  },
  plugins: [
    vue(),

    vueJsx(),

    // 自动导入 vue
    AutoImport({
      // global imports to register
      imports: [
        // presets
        'vue',
        'vue-router',
        'pinia'
      ],
      // Generate corresponding .eslintrc-auto-import.json file.
      // eslint globals Docs - https://eslint.org/docs/user-guide/configuring/language-options#specifying-globals
      eslintrc: {
        enabled: true, // Default `false`
        filepath: './.eslintrc-auto-import.json', // Default `./.eslintrc-auto-import.json`
        globalsPropValue: true // Default `true`, (true | false | 'readonly' | 'readable' | 'writable' | 'writeable')
      },
      // Filepath to generate corresponding .d.ts file.
      // Defaults to './auto-imports.d.ts' when `typescript` is installed locally.
      // Set `false` to disable.
      dts: './types/auto-imports.d.ts'
    }),

    // 按需加载 ant-design-vue 组件
    Components({
      types: [
        {
          from: 'vue-router',
          names: ['RouterLink', 'RouterView']
        }
      ],
      resolvers: [
        AntDesignVueResolver({
          resolveIcons: true,
          importStyle: 'less'
        })
      ],
      dts: './types/components.d.ts'
    }),

    {
      name: 'html-title',
      transformIndexHtml: {
        enforce: 'pre',
        transform: html => html.replace(/<%- title %>/g, projectTitle)
      }
    },

    VueI18n({
      runtimeOnly: false,
      compositionOnly: true,
      fullInstall: true,
      include: [fileURLToPath(new URL('./src/locales/lang/**/*.json', import.meta.url))]
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '#': fileURLToPath(new URL('./pro-components', import.meta.url))
    }
  },
  css: {
    preprocessorOptions: {
      less: {
        javascriptEnabled: true,
        modifyVars: {
          'root-entry-name': 'variable'
        }
      }
    }
  },
  optimizeDeps: {
    include: [
      ...antdvStyleDeps,
      'vue',
      'vue-router',
      'pinia',
      'axios',
      '@vueuse/core',
      '@vueuse/shared',
      '@ant-design/icons-vue',
      'ant-design-vue/es/table',
      'ant-design-vue/es/tree-select',
      'ant-design-vue/es/vc-util/get',
      'ant-design-vue/es/_util/props-util',
      'dayjs',
      'crypto-js/index',
      '@ballcat/vue-cropper'
    ]
  }
})
