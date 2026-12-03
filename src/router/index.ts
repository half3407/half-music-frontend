import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import PlaylistDetail from '../views/PlaylistDetail.vue'
import SongDetail from '../views/SongDetail.vue'
import ProfileView from '../views/ProfileView.vue'
import AdminView from '../views/AdminView.vue'
import SongListView from '../views/SongListView.vue'
import UserListView from '../views/UserListView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/login', name: 'login', component: LoginView },
    { path: '/playlist/:id', name: 'playlist-detail', component: PlaylistDetail },
    { path: '/song/:id', name: 'song-detail', component: SongDetail },
    { path: '/profile', name: 'profile', component: ProfileView, meta: { requiresAuth: true } },
    { path: '/admin', name: 'admin', component: AdminView, meta: { requiresAuth: true, requiresAdmin: true } },
    { path: '/search', name: 'search', component: () => import('../views/SearchView.vue') },
    { path: '/songs', name: 'songs', component: SongListView },
    { path: '/users', name: 'users', component: UserListView },
  ]
})

router.beforeEach((to) => {
  const user = useUserStore()
  if (to.meta.requiresAuth && !user.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.requiresAdmin && !user.isAdmin) return { name: 'home' }
  if (to.name === 'login' && user.isLoggedIn) return { name: 'home' }
})

export default router