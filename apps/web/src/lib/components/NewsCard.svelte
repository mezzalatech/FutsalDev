<script lang="ts">
  import type { Article } from "../types";
  export let article: Article;
</script>

<article class="glass-panel rounded-3xl overflow-hidden border border-brand-500/20 glass-card-hover flex flex-col h-full group shadow-xl">
  <!-- Image Thumbnail -->
  <div class="relative h-48 overflow-hidden">
    <img 
      src={article.coverImageUrl} 
      alt={article.title} 
      class="w-full h-full object-cover group-hover:scale-105 transition duration-300"
    />
    <div class="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/40 to-transparent"></div>
    <span class="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md">
      {article.category}
    </span>
  </div>

  <!-- Content -->
  <div class="p-5 flex-1 flex flex-col justify-between">
    <div>
      <div class="flex items-center space-x-2 text-xs text-teal-300/60 mb-2">
        <span>{article.authorName}</span>
        <span>•</span>
        <span>{article.publishedAt}</span>
      </div>

      <h3 class="text-base font-bold text-white group-hover:text-brand-300 transition font-heading line-clamp-2 mb-2 leading-snug">
        {article.title}
      </h3>

      <p class="text-xs text-teal-100/70 line-clamp-3 leading-relaxed">
        {article.summary}
      </p>
    </div>

    <div class="mt-4 pt-3 border-t border-brand-500/10 flex items-center text-xs font-semibold text-brand-300 group-hover:text-brand-200">
      <span>Baca Selengkapnya</span>
      <svg class="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
      </svg>
    </div>
  </div>
</article>
