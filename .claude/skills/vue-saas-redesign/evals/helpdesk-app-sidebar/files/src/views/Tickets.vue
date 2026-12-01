<script setup>
import { computed } from 'vue'
import { tickets } from '../data'
const props = defineProps({ search: { type: String, default: '' } })
const rows = computed(() => tickets.filter(t => t.subject.toLowerCase().includes(props.search.toLowerCase())))
</script>

<template>
  <div style="display:flex;justify-content:space-between;align-items:center">
    <h1>Tickets</h1>
    <button>New ticket</button>
  </div>
  <div class="box" style="padding:0">
    <table>
      <tr><th>#</th><th>Subject</th><th>Customer</th><th>Priority</th><th>Status</th><th>Updated</th></tr>
      <tr v-for="t in rows" :key="t.id">
        <td>{{ t.id }}</td><td>{{ t.subject }}</td><td>{{ t.customer }}</td>
        <td><span class="tag" :class="t.priority">{{ t.priority }}</span></td>
        <td>{{ t.status }}</td><td>{{ t.updated }}</td>
      </tr>
    </table>
    <p v-if="!rows.length" style="padding:15px">No tickets match "{{ search }}"</p>
  </div>
</template>
