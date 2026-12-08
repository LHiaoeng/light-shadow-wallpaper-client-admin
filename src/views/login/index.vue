<template>
  <main class="admin-auth">
    <aside class="admin-auth__showcase" aria-hidden="false">
      <img class="admin-auth__backdrop" src="@/assets/admin-auth-backdrop.jpg" alt="" />
      <div class="admin-auth__showcase-overlay">
        <div class="admin-auth__brand-bar">
          <div class="admin-auth__brand">
            <img class="admin-auth__logo" src="@/assets/breadj-logo.svg" alt="面包集" />
            <span class="admin-auth__brand-name">{{ brandName }}</span>
          </div>
          <div class="admin-auth__lang-mobile">
            <SelectLanguage />
          </div>
        </div>

        <div class="admin-auth__statement">
          <p class="admin-auth__headline">{{ projectDesc }}</p>
          <p class="admin-auth__subline">集中管理壁纸、账号与开放服务</p>
        </div>
      </div>
    </aside>

    <section class="admin-auth__panel">
      <header class="admin-auth__topbar">
        <div class="admin-auth__lang-desktop">
          <SelectLanguage />
        </div>
      </header>

      <div class="admin-auth__stage">
        <login-content />
      </div>

      <login-footer />
    </section>
  </main>
</template>

<script setup lang="ts">
import LoginContent from './components/LoginContent.vue'
import LoginFooter from './components/LoginFooter.vue'
import SelectLanguage from '@/components/SelectLanguage/index.vue'
import { brandName, projectDesc } from '@/config'
import { defineOptions } from 'vue'

defineOptions({ name: 'LoginPage' })
</script>

<style lang="less" scoped>
@import 'index.less';
</style>
