<template>
  <div class="app-shell" :class="{ 'sidebar-open': sidebarOpen, 'sidebar-collapsed': sidebarCollapsed }">
    <AppSidebar
      :open="sidebarOpen"
      :collapsed="sidebarCollapsed"
      @close="sidebarOpen = false"
      @toggle-collapse="toggleSidebarCollapsed"
    />

    <div class="app-main">
      <header class="app-topbar">
        <button
          class="menu-button"
          type="button"
          :aria-label="t('nav.aria.openMenu')"
          :aria-expanded="sidebarOpen ? 'true' : 'false'"
          @click="sidebarOpen = true"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
        <div class="topbar-title">
          <span v-if="currentNav" class="topbar-section">{{ t(currentSectionKey) }}</span>
          <svg v-if="currentNav" class="topbar-sep" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M6 4l4 4-4 4" /></svg>
          <h1 class="topbar-page">{{ currentNav ? t(currentNav.labelKey) : t('nav.companyName') }}</h1>
        </div>
        <div class="topbar-actions">
          <LanguageSwitcher />
          <ProfileMenu
            @show-profile-details="showProfileDetails = true"
            @show-tasks="showTasks = true"
          />
        </div>
      </header>

      <FilterBar />

      <main class="app-content">
        <router-view v-slot="{ Component, route }">
          <transition name="page" mode="out-in">
            <component :is="Component" :key="route.path" />
          </transition>
        </router-view>
      </main>
    </div>

    <div v-if="sidebarOpen" class="sidebar-backdrop" aria-hidden="true" @click="sidebarOpen = false"></div>

    <ProfileDetailsModal
      :is-open="showProfileDetails"
      @close="showProfileDetails = false"
    />

    <TasksModal
      :is-open="showTasks"
      :tasks="tasks"
      @close="showTasks = false"
      @add-task="addTask"
      @delete-task="deleteTask"
      @toggle-task="toggleTask"
    />

    <CommandPalette />
  </div>
</template>

<script>
import { ref, onMounted, onBeforeUnmount, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from './api'
import { useAuth } from './composables/useAuth'
import { useI18n } from './composables/useI18n'
import FilterBar from './components/FilterBar.vue'
import ProfileMenu from './components/ProfileMenu.vue'
import ProfileDetailsModal from './components/ProfileDetailsModal.vue'
import TasksModal from './components/TasksModal.vue'
import LanguageSwitcher from './components/LanguageSwitcher.vue'
import CommandPalette from './components/CommandPalette.vue'
import AppSidebar, { NAV_ITEMS, NAV_SECTIONS } from './components/AppSidebar.vue'
import { useSidebarCollapse } from './composables/useSidebarCollapse'

export default {
  name: 'App',
  components: {
    FilterBar,
    ProfileMenu,
    ProfileDetailsModal,
    TasksModal,
    LanguageSwitcher,
    AppSidebar,
    CommandPalette
  },
  setup() {
    const { currentUser } = useAuth()
    const { t } = useI18n()
    const showProfileDetails = ref(false)
    const showTasks = ref(false)
    const apiTasks = ref([])
    const route = useRoute()

    // Mobile navigation drawer (below 900px the sidebar is off-canvas)
    const sidebarOpen = ref(false)

    // Icon-rail mode for widths above the drawer breakpoint (see composable)
    const { collapsed: sidebarCollapsed, toggleCollapsed: toggleSidebarCollapsed } = useSidebarCollapse()

    // Topbar title comes from the same nav array the sidebar renders
    const currentNav = computed(() => NAV_ITEMS.find(item => item.to === route.path) || null)
    const currentSectionKey = computed(() => currentNav.value ? NAV_SECTIONS[currentNav.value.section] : '')

    // Close the drawer after navigating, otherwise it keeps covering the new page
    watch(() => route.path, () => { sidebarOpen.value = false })

    const onKeydown = (e) => {
      if (e.key === 'Escape' && sidebarOpen.value) sidebarOpen.value = false
    }

    // Merge mock tasks from currentUser with API tasks
    const tasks = computed(() => {
      return [...currentUser.value.tasks, ...apiTasks.value]
    })

    const loadTasks = async () => {
      try {
        apiTasks.value = await api.getTasks()
      } catch (err) {
        console.error('Failed to load tasks:', err)
      }
    }

    const addTask = async (taskData) => {
      try {
        const newTask = await api.createTask(taskData)
        // Add new task to the beginning of the array
        apiTasks.value.unshift(newTask)
      } catch (err) {
        console.error('Failed to add task:', err)
      }
    }

    const deleteTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const isMockTask = currentUser.value.tasks.some(t => t.id === taskId)

        if (isMockTask) {
          // Remove from mock tasks
          const index = currentUser.value.tasks.findIndex(t => t.id === taskId)
          if (index !== -1) {
            currentUser.value.tasks.splice(index, 1)
          }
        } else {
          // Remove from API tasks
          await api.deleteTask(taskId)
          apiTasks.value = apiTasks.value.filter(t => t.id !== taskId)
        }
      } catch (err) {
        console.error('Failed to delete task:', err)
      }
    }

    const toggleTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const mockTask = currentUser.value.tasks.find(t => t.id === taskId)

        if (mockTask) {
          // Toggle mock task status
          mockTask.status = mockTask.status === 'pending' ? 'completed' : 'pending'
        } else {
          // Toggle API task
          const updatedTask = await api.toggleTask(taskId)
          const index = apiTasks.value.findIndex(t => t.id === taskId)
          if (index !== -1) {
            apiTasks.value[index] = updatedTask
          }
        }
      } catch (err) {
        console.error('Failed to toggle task:', err)
      }
    }

    onMounted(() => {
      loadTasks()
      window.addEventListener('keydown', onKeydown)
    })
    onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

    return {
      t,
      sidebarOpen,
      sidebarCollapsed,
      toggleSidebarCollapsed,
      currentNav,
      currentSectionKey,
      showProfileDetails,
      showTasks,
      tasks,
      addTask,
      deleteTask,
      toggleTask
    }
  }
}
</script>

<style>
/* Shell layout. Tokens and shared classes live in src/styles/. */
/*
 * The sidebar column tracks --sidebar-current-width, which the collapsed rail
 * shrinks to 64px; AppSidebar reads the same variable so both animate together.
 */
.app-shell {
  --sidebar-current-width: var(--sidebar-width);
  display: grid;
  grid-template-columns: var(--sidebar-current-width) minmax(0, 1fr);
  min-height: 100vh;
  transition: grid-template-columns 200ms ease;
}

.app-shell.sidebar-collapsed {
  --sidebar-current-width: var(--sidebar-collapsed-width);
}

@media (prefers-reduced-motion: reduce) {
  .app-shell { transition: none; }
}

.app-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.app-topbar {
  position: sticky;
  top: 0;
  z-index: 30;
  height: var(--topbar-height);
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 0 var(--space-8);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.menu-button {
  display: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-left: calc(-1 * var(--space-2));
  border: 0;
  background: none;
  border-radius: var(--radius-md);
  color: var(--color-text);
  cursor: pointer;
  flex-shrink: 0;
}
.menu-button:hover {
  background: var(--color-surface-hover);
}

.topbar-title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  flex: 1;
}

.topbar-section {
  font-size: var(--text-base);
  color: var(--color-text-muted);
  white-space: nowrap;
}

.topbar-sep {
  color: var(--color-text-subtle);
  flex-shrink: 0;
}

.topbar-page {
  font-size: var(--text-base);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}

.app-content {
  flex: 1;
  width: 100%;
  max-width: var(--content-max-width);
  margin: 0 auto;
  padding: var(--space-8);
}

.sidebar-backdrop {
  display: none;
}

@media (max-width: 900px) {
  /* Drawer mode: the sidebar leaves the grid and always uses its full width */
  .app-shell,
  .app-shell.sidebar-collapsed {
    --sidebar-current-width: var(--sidebar-width);
    grid-template-columns: minmax(0, 1fr);
  }

  .app-topbar {
    padding: 0 var(--space-4);
  }

  .menu-button {
    display: inline-flex;
  }

  .topbar-section,
  .topbar-sep {
    display: none;
  }

  .app-content {
    padding: var(--space-4);
  }

  .sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 50;
    background: rgba(15, 23, 42, 0.5);
  }
}
</style>
