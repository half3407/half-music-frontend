<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { usePlayerStore } from '@/stores/player'
import request from '@/utils/request'

interface Track {
  id: number
  name: string
  singer: string
  url?: string | null
}

interface Playlist {
  id: number
  name: string
  songs_count: number
}

const route = useRoute()
const player = usePlayerStore()
const query = computed(() => typeof route.query.q === 'string' ? route.query.q.trim() : '')
const pageSize = 12

function useResults<T>(load: (q: string, page: number, signal: AbortSignal) => Promise<T[]>) {
  const items = ref<T[]>([])
  const page = ref(1)
  const shownPage = ref(1)
  const loading = ref(false)
  const error = ref(false)
  const hasNext = ref(false)
  const retry = ref(0)

  watch(query, () => { page.value = 1 }, { flush: 'sync' })
  watch([query, page, retry], async ([q, targetPage], previous, onCleanup) => {
    if (!previous.length || q !== previous[0]) {
      items.value = []
      shownPage.value = 1
      hasNext.value = false
    }
    error.value = false
    if (!q) {
      loading.value = false
      return
    }
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.value = true
    try {
      const result = await load(q, targetPage, controller.signal)
      if (controller.signal.aborted) return
      if (!result.length && targetPage > shownPage.value) {
        hasNext.value = false
      } else {
        items.value = result
        shownPage.value = targetPage
        hasNext.value = result.length === pageSize
      }
    } catch {
      if (!controller.signal.aborted) error.value = true
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  }, { immediate: true })

  return { items, shownPage, loading, error, hasNext,
    go: (target: number) => { page.value = target },
    retry: () => { retry.value++ },
  }
}

const { items: tracks, shownPage: trackPage, loading: tracksLoading, error: tracksError,
  hasNext: moreTracks, go: goTracks, retry: retryTracks } = useResults<Track>(async (q, page, signal) => {
  const { data } = await request.post<{ songs: Track[] }>('/songs/search_song', null, {
    params: { keyword: q, page, page_size: pageSize }, signal,
  })
  return data.songs
})

const { items: lists, shownPage: listPage, loading: listsLoading, error: listsError,
  hasNext: moreLists, go: goLists, retry: retryLists } = useResults<Playlist>(async (q, page, signal) => {
  const { data } = await request.post<{ playlist: Playlist }[]>('/playlists/search_playlist', null, {
    params: { playlist_name: q, page, page_size: pageSize }, signal,
  })
  return data.map(({ playlist }) => playlist)
})

function play(track: Track) {
  if (track.url) player.play(track, tracks.value.filter((item) => item.url))
}
</script>

<template>
  <div class="search-results">
    <h1>搜索结果<span v-if="query">：{{ query }}</span></h1>
    <p v-if="!query">请输入歌曲、歌手或歌单名。</p>
    <template v-else>
      <section aria-label="歌曲结果">
        <h2>歌曲</h2>
        <p v-if="tracksLoading" role="status">正在搜索歌曲…</p>
        <p v-else-if="tracksError" role="alert">歌曲搜索失败。 <button @click="retryTracks">重试</button></p>
        <p v-else-if="!tracks.length">没有匹配的歌曲。</p>
        <ul v-if="tracks.length">
          <li v-for="track in tracks" :key="track.id">
            <router-link :to="{ name: 'song-detail', params: { id: track.id } }">{{ track.name }}</router-link>
            <span>{{ track.singer }}</span>
            <button v-if="track.url" type="button" @click="play(track)">播放</button>
          </li>
        </ul>
        <div v-if="trackPage > 1 || moreTracks" class="pager" aria-label="歌曲分页">
          <button type="button" :disabled="tracksLoading || trackPage === 1" @click="goTracks(trackPage - 1)">上一页</button>
          <span>第 {{ trackPage }} 页</span>
          <button type="button" :disabled="tracksLoading || !moreTracks" @click="goTracks(trackPage + 1)">下一页</button>
        </div>
      </section>
      <section aria-label="歌单结果">
        <h2>歌单</h2>
        <p v-if="listsLoading" role="status">正在搜索歌单…</p>
        <p v-else-if="listsError" role="alert">歌单搜索失败。 <button @click="retryLists">重试</button></p>
        <p v-else-if="!lists.length">没有匹配的歌单。</p>
        <ul v-if="lists.length">
          <li v-for="list in lists" :key="list.id">
            <router-link :to="{ name: 'playlist-detail', params: { id: list.id } }">{{ list.name }}</router-link>
            <span>{{ list.songs_count }} 首</span>
          </li>
        </ul>
        <div v-if="listPage > 1 || moreLists" class="pager" aria-label="歌单分页">
          <button type="button" :disabled="listsLoading || listPage === 1" @click="goLists(listPage - 1)">上一页</button>
          <span>第 {{ listPage }} 页</span>
          <button type="button" :disabled="listsLoading || !moreLists" @click="goLists(listPage + 1)">下一页</button>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.search-results section { margin: 24px 0; }
ul { padding: 0; list-style: none; }
li { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 10px 0; }
li a { font-weight: 600; }
li span { color: var(--text-muted); }
.pager { display: flex; align-items: center; gap: 10px; }
</style>
