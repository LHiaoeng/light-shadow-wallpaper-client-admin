<template>
  <main class="admin-auth">
    <div class="admin-auth__bg" aria-hidden="true">
      <img
        class="admin-auth__bg-img"
        :src="keyArt1280"
        :srcset="keyArtSrcSet"
        sizes="100vw"
        alt=""
      />
    </div>

    <header class="admin-auth__header">
      <img
        class="admin-auth__lockup"
        src="@/assets/breadj-lockup-navbar-light.svg"
        :alt="brandName"
      />
      <div class="admin-auth__lang">
        <SelectLanguage />
      </div>
    </header>

    <section class="admin-auth__stage">
      <div class="admin-auth__slot">
        <div class="admin-auth__card">
          <login-content />
        </div>
        <login-footer />
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import LoginContent from './components/LoginContent.vue'
import LoginFooter from './components/LoginFooter.vue'
import SelectLanguage from '@/components/SelectLanguage/index.vue'
import keyArt1280 from '@/assets/key-art/breadj-illust-toast-j-light-left-1280.webp'
import keyArt1920 from '@/assets/key-art/breadj-illust-toast-j-light-left-1920.webp'
import { brandName } from '@/config'
import { defineOptions } from 'vue'

defineOptions({ name: 'LoginPage' })

const keyArtSrcSet = `${keyArt1280} 1280w, ${keyArt1920} 1920w`
</script>

<style lang="less" scoped>
@import 'index.less';
</style>
