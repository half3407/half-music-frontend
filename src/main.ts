import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './styles/vars.css'
import { onSessionExpired } from './utils/request'

const app = createApp(App)
app.use(createPinia())  // 启用 Pinia
app.use(router)         // 启用 Router
onSessionExpired(() => {
  const current = router.currentRoute.value
  if (current.name !== 'login') {
    void router.replace({
      name: 'login',
      query: current.meta.requiresAuth ? { redirect: current.fullPath } : {},
    })
  }
})
app.mount('#app')