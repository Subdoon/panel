<script setup>
import { adminPermissions } from '../../services/adminSession.js'
import { canAccess } from '../../utils/permissions.js'
import GenresPageSkeleton from '../genres/GenresPageSkeleton.vue'
import GenreEditorSkeleton from '../genres/GenreEditorSkeleton.vue'
import CastsPageSkeleton from '../casts/CastsPageSkeleton.vue'
import CastEditorSkeleton from '../casts/CastEditorSkeleton.vue'
import StreamingChannelsSkeleton from '../streaming-channels/StreamingChannelsSkeleton.vue'
import StreamingChannelEditorSkeleton from '../streaming-channels/StreamingChannelEditorSkeleton.vue'
import LanguagesPageSkeleton from '../languages/LanguagesPageSkeleton.vue'
import LanguageEditorSkeleton from '../languages/LanguageEditorSkeleton.vue'
import CountriesPageSkeleton from '../countries/CountriesPageSkeleton.vue'
import CountryEditorSkeleton from '../countries/CountryEditorSkeleton.vue'
import AgeRatingsPageSkeleton from '../age-ratings/AgeRatingsPageSkeleton.vue'
import AgeRatingEditorSkeleton from '../age-ratings/AgeRatingEditorSkeleton.vue'

defineProps({ layout: { type: String, required: true } })
const layouts = {
  'genres': GenresPageSkeleton,
  'genre-editor': GenreEditorSkeleton,
  'casts': CastsPageSkeleton,
  'cast-editor': CastEditorSkeleton,
  'streaming-channels': StreamingChannelsSkeleton,
  'streaming-channel-editor': StreamingChannelEditorSkeleton,
  'languages': LanguagesPageSkeleton,
  'language-editor': LanguageEditorSkeleton,
  'countries': CountriesPageSkeleton,
  'country-editor': CountryEditorSkeleton,
  'age-ratings': AgeRatingsPageSkeleton,
  'age-rating-editor': AgeRatingEditorSkeleton,
}
</script>

<template>
  <component
    :is="layouts[layout]"
    v-bind="layout.endsWith('-editor') ? {} : { stats: canAccess(adminPermissions, `GET /api/admin/${layout}/stats`) }"
  />
</template>
