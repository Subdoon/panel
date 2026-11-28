<script setup>
import { computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import BlogPostsPage from './BlogPostsPage.vue'
import { useBlogAccess } from '../composables/useBlog.js'
const can = useBlogAccess(), router = useRouter()
const destination = computed(() => can('posts.index') ? null : can('posts.store') ? 'posts/create' : ['categories', 'series', 'comments', 'reminders', 'assets'].find(resource => can(`${resource}.index`) || (resource === 'assets' && can('assets.store'))))
watch(destination, value => { if (value) router.replace(`/blog/${value}`) }, { immediate: true })
</script>
<template><BlogPostsPage v-if="can('posts.index')" /></template>
