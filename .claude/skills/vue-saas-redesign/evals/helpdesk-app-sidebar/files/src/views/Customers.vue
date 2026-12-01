<script setup>
import { customers } from '../data'
</script>

<template>
  <h1>Customers</h1>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;margin-top:15px">
    <div v-for="c in customers" :key="c.name" class="box" style="margin:0">
      <b style="font-size:17px">{{ c.name }}</b>
      <div style="color:#888;font-size:13px;margin:4px 0 10px">{{ c.plan }} plan</div>
      <div>{{ c.seats }} seats</div>
      <div>{{ c.open }} open tickets</div>
    </div>
  </div>
</template>
