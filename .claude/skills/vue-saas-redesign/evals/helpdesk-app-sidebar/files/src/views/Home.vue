<script setup>
import { computed } from 'vue'
import { tickets } from '../data'
const open = computed(() => tickets.filter(t => t.status === 'Open').length)
const pending = computed(() => tickets.filter(t => t.status === 'Pending').length)
const solved = computed(() => tickets.filter(t => t.status === 'Solved').length)
</script>

<template>
  <h1>Home</h1>
  <p style="color:#777;margin-top:0">Overview of your support queue</p>
  <div class="stats">
    <div class="stat">Open<b>{{ open }}</b></div>
    <div class="stat">Pending<b>{{ pending }}</b></div>
    <div class="stat">Solved this week<b>{{ solved }}</b></div>
    <div class="stat">Avg first reply<b>2h 14m</b></div>
  </div>
  <div class="box">
    <h3 style="margin-top:0">Recent tickets</h3>
    <table>
      <tr><th>#</th><th>Subject</th><th>Customer</th><th>Status</th></tr>
      <tr v-for="t in tickets.slice(0, 4)" :key="t.id"><td>{{ t.id }}</td><td>{{ t.subject }}</td><td>{{ t.customer }}</td><td>{{ t.status }}</td></tr>
    </table>
  </div>
</template>
