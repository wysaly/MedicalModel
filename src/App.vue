<template>
  <el-container class="app-container">
    <router-view />
  </el-container>
</template>

<script setup lang="ts">
</script>

<style scoped>
.app-container {
  width: 100%;
  height: 100vh;
}
</style>

<style>
:root {
  --color-primary: #52c41a;
  --color-primary-light: #b7eb8f;
  --color-primary-dark: #389e0d;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  min-height: 100vh;
}
</style>
