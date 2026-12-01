<script setup>
import { ref } from 'vue'
const search = ref('')
</script>

<template>
  <div>
    <div class="header">
      <span class="brand">Helpdesk Lite</span>
      <router-link to="/">Home</router-link>
      <router-link to="/tickets">Tickets</router-link>
      <router-link to="/customers">Customers</router-link>
      <router-link to="/settings">Settings</router-link>
      <input v-model="search" class="search" placeholder="Search tickets..." />
      <span class="user">Jamie R.</span>
    </div>
    <div class="page">
      <router-view :search="search" />
    </div>
  </div>
</template>
