import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Tickets from '../views/Tickets.vue'
import Customers from '../views/Customers.vue'
import Settings from '../views/Settings.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: Home },
    { path: '/tickets', name: 'tickets', component: Tickets },
    { path: '/customers', name: 'customers', component: Customers },
    { path: '/settings', name: 'settings', component: Settings }
  ]
})
