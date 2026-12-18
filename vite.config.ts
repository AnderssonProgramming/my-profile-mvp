import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Arriving from the other site (same origin), a cross-site view transition animates to this
 * page's first frame, which should be the rendered app, not an empty #root. An inline head
 * script then adds a render-blocking copy of the entry script (same module, so it runs once;
 * main.tsx renders synchronously in that case). Direct visits are not blocked, which keeps
 * first paint and blocking time as they were.
 */
const renderBlockingOnArrival = (): Plugin => ({
  name: 'render-blocking-on-arrival',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => {
      const src = html.match(/<script type="module" crossorigin src="([^"]+)"><\/script>/)?.[1]
      if (!src) throw new Error('render-blocking-on-arrival: entry script not found')
      const inline =
        `<script>try{if(document.referrer&&new URL(document.referrer).origin===location.origin){` +
        `var s=document.createElement('script');s.type='module';s.crossOrigin='';s.src=${JSON.stringify(src)};` +
        `s.setAttribute('blocking','render');document.head.appendChild(s)}}catch(e){}</script>`
      return html.replace('</head>', `  ${inline}\n  </head>`)
    },
  },
})

export default defineConfig({
  plugins: [react(), renderBlockingOnArrival()],
  base: './',
  build: {
    chunkSizeWarningLimit: 2000,
  },
})
