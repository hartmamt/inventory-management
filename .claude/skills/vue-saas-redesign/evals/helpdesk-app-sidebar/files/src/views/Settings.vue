<script setup>
import { ref } from 'vue'
const name = ref('Helpdesk Lite')
const replyTime = ref('4h')
const saved = ref(false)
</script>

<template>
  <h1>Settings</h1>
  <div class="box" style="max-width:500px">
    <label>Workspace name</label>
    <input v-model="name" type="text" />
    <label>Target first reply</label>
    <select v-model="replyTime"><option>1h</option><option>4h</option><option>24h</option></select>
    <div style="margin-top:20px"><button @click="saved = true">Save</button> <span v-if="saved">Saved!</span></div>
  </div>
</template>
