<template>
  <div
    v-if="isOpen"
    class="palette-overlay"
    :class="{ 'reduced-motion': reducedMotion }"
    @mousedown.self="close"
  >
    <div
      ref="monitorEl"
      class="palette-monitor"
      role="dialog"
      aria-modal="true"
      :aria-label="t('palette.dialogLabel')"
      @mousedown="onMonitorMouseDown"
    >
      <div ref="screenEl" class="palette-screen" :class="{ 'is-fallback': useFallback }">
        <canvas v-show="!useFallback" ref="canvasEl" class="palette-canvas" aria-hidden="true"></canvas>

        <div v-if="useFallback" ref="fallbackEl" class="palette-fallback" aria-hidden="true">
          <div
            v-for="line in lines"
            :key="line.id"
            class="fb-line"
            :class="'fb-' + line.kind"
          >{{ line.text || ' ' }}</div>
          <div class="fb-line fb-prompt">{{ promptSymbol }} {{ input }}<span class="fb-cursor" :class="{ blink: !reducedMotion }">&nbsp;</span></div>
        </div>

        <input
          ref="inputEl"
          v-model="input"
          class="palette-input"
          type="text"
          :aria-label="t('palette.inputLabel')"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          @keydown="onKeydown"
        />
      </div>
      <div class="palette-brand" aria-hidden="true">{{ t('palette.title') }}</div>
      <div class="palette-led" aria-hidden="true"></div>
    </div>

    <div class="sr-only" aria-live="polite">{{ liveText }}</div>
  </div>
</template>

<script>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useCommandPalette } from '../composables/useCommandPalette'
import { useI18n } from '../composables/useI18n'
import { isWebGLAvailable, createCrtRenderer } from '../utils/crtRenderer'

const FONT_STACK = '"IBM Plex Mono", "SF Mono", Menlo, monospace'
const FONT_PX = 16
const LINE_H = 1.35
const PAD_RATIO = 0.05
// The shader reads only the green channel, so "kind" is carried by brightness.
const KIND_COLORS = {
  ok: '#d8ffe2',
  out: '#6dff9a',
  warn: '#f0ffb0',
  err: '#ffffff',
  dim: '#2f8a4c',
  cmd: '#b6ffc8'
}
const MAX_LINES = 500

export default {
  name: 'CommandPalette',
  setup() {
    const { t } = useI18n()
    const { isOpen, close, toggle, run, complete } = useCommandPalette()

    const input = ref('')
    const lines = ref([])
    const liveText = ref('')
    const history = []
    let historyIndex = -1
    let booted = false
    let busy = false

    const monitorEl = ref(null)
    const screenEl = ref(null)
    const canvasEl = ref(null)
    const fallbackEl = ref(null)
    const inputEl = ref(null)

    const promptSymbol = computed(() => t('palette.prompt'))

    // --- reduced motion ---------------------------------------------------
    const motionQuery = typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null
    const reducedMotion = ref(!!motionQuery?.matches)
    const onMotionChange = (e) => { reducedMotion.value = e.matches }

    // --- WebGL vs DOM fallback ---------------------------------------------
    let forceFallback = false
    try { forceFallback = localStorage.getItem('palette-no-webgl') === '1' } catch { /* ignore */ }
    const useFallback = ref(forceFallback || !isWebGLAvailable())

    let renderer = null
    let source = null
    let srcCtx = null
    let resizeObs = null
    let rafId = 0
    let startTime = 0
    let dirty = true

    // Each scrollback line gets a stable id for v-for keys.
    let nextId = 0
    const push = (...newLines) => {
      for (const l of newLines) l.id = ++nextId
      lines.value.push(...newLines)
      if (lines.value.length > MAX_LINES) lines.value.splice(0, lines.value.length - MAX_LINES)
      dirty = true
    }

    // --- Canvas text drawing -----------------------------------------------
    const wrapLine = (ctx, text, maxW) => {
      if (!text) return ['']
      const out = []
      // Preserve leading indentation, wrap on spaces, hard-break very long words.
      const words = text.split(/(\s+)/)
      let cur = ''
      for (const w of words) {
        const next = cur + w
        if (ctx.measureText(next).width <= maxW || cur === '') {
          if (ctx.measureText(next).width > maxW) {
            // single long token: hard break
            let chunk = ''
            for (const ch of next) {
              if (ctx.measureText(chunk + ch).width > maxW && chunk) { out.push(chunk); chunk = ch } else chunk += ch
            }
            cur = chunk
          } else {
            cur = next
          }
        } else {
          out.push(cur.trimEnd())
          cur = w.trimStart()
        }
      }
      out.push(cur)
      return out
    }

    const drawSource = (time) => {
      if (!source || !srcCtx) return
      const dpr = window.devicePixelRatio || 1
      const w = source.width
      const h = source.height
      const ctx = srcCtx
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, w, h)
      ctx.scale(dpr, dpr)

      const cssW = w / dpr
      const cssH = h / dpr
      const padX = cssW * PAD_RATIO + 8
      const padY = cssH * PAD_RATIO + 6
      const maxW = cssW - padX * 2
      const lh = FONT_PX * LINE_H
      ctx.font = `${FONT_PX}px ${FONT_STACK}`
      ctx.textBaseline = 'top'

      // Build visual rows (wrapped), newest at bottom.
      const rows = []
      for (const line of lines.value) {
        const prefix = line.kind === 'err' ? '! ' : line.kind === 'warn' ? '* ' : ''
        for (const seg of wrapLine(ctx, prefix + line.text, maxW)) rows.push({ text: seg, kind: line.kind })
      }
      const promptText = `${promptSymbol.value} ${input.value}`
      const promptRows = wrapLine(ctx, promptText, maxW - FONT_PX * 0.7)
      promptRows.forEach((seg) => rows.push({ text: seg, kind: 'cmd', prompt: true }))

      const capacity = Math.max(1, Math.floor((cssH - padY * 2) / lh))
      const visible = rows.slice(-capacity)
      visible.forEach((row, i) => {
        const y = padY + i * lh
        const bold = row.kind === 'ok' || row.kind === 'err' || row.kind === 'warn'
        ctx.font = `${bold ? '600 ' : ''}${FONT_PX}px ${FONT_STACK}`
        ctx.fillStyle = KIND_COLORS[row.kind] || KIND_COLORS.out
        ctx.fillText(row.text, padX, y)
      })

      // Block cursor after the last prompt row.
      const showCursor = reducedMotion.value || Math.floor(time * 1.9) % 2 === 0
      if (showCursor && visible.length) {
        const last = visible[visible.length - 1]
        ctx.font = `${FONT_PX}px ${FONT_STACK}`
        const x = padX + ctx.measureText(last.text).width + 1
        const y = padY + (visible.length - 1) * lh
        ctx.fillStyle = KIND_COLORS.ok
        ctx.fillRect(x, y, FONT_PX * 0.6, FONT_PX * 1.1)
      }
    }

    const resizeSource = () => {
      if (!source || !screenEl.value) return
      // Use layout size, not getBoundingClientRect: the power-on animation scales the
      // monitor with a CSS transform, which would otherwise size the canvas a few px tall.
      const el = screenEl.value
      const dpr = window.devicePixelRatio || 1
      const w = Math.max(1, Math.round(el.clientWidth * dpr))
      const h = Math.max(1, Math.round(el.clientHeight * dpr))
      if (source.width !== w || source.height !== h) {
        source.width = w
        source.height = h
      }
      dirty = true
    }

    const frame = (now) => {
      rafId = 0
      if (!isOpen.value || !renderer) return
      const time = (now - startTime) / 1000
      const motion = !reducedMotion.value
      // Under reduced motion only redraw when something changed.
      if (motion || dirty) {
        drawSource(time)
        renderer.render(time, motion)
        dirty = false
      }
      rafId = requestAnimationFrame(frame)
    }

    const stopLoop = () => {
      if (rafId) cancelAnimationFrame(rafId)
      rafId = 0
    }

    const teardownGl = () => {
      stopLoop()
      resizeObs?.disconnect()
      resizeObs = null
      renderer?.destroy()
      renderer = null
    }

    const setupGl = () => {
      if (useFallback.value || !canvasEl.value || !screenEl.value) return
      if (!source) {
        source = document.createElement('canvas')
        srcCtx = source.getContext('2d')
      }
      resizeSource()
      renderer = createCrtRenderer(canvasEl.value, source)
      if (!renderer) {
        useFallback.value = true
        return
      }
      resizeObs = new ResizeObserver(resizeSource)
      resizeObs.observe(screenEl.value)
      startTime = performance.now()
      dirty = true
      rafId = requestAnimationFrame(frame)
    }

    // --- Open / close -------------------------------------------------------
    let previousFocus = null

    const focusInput = () => { inputEl.value?.focus({ preventScroll: true }) }

    const scrollFallback = () => {
      if (!useFallback.value) return
      nextTick(() => {
        if (fallbackEl.value) fallbackEl.value.scrollTop = fallbackEl.value.scrollHeight
      })
    }

    watch(isOpen, async (open) => {
      if (open) {
        previousFocus = document.activeElement
        if (!booted) {
          booted = true
          push({ text: t('palette.title'), kind: 'ok' }, { text: t('palette.boot'), kind: 'dim' }, { text: '', kind: 'out' })
        }
        await nextTick()
        focusInput()
        setupGl()
        scrollFallback()
      } else {
        teardownGl()
        const el = previousFocus
        previousFocus = null
        if (el && typeof el.focus === 'function' && document.contains(el)) el.focus()
      }
    })

    watch([input, () => lines.value.length, reducedMotion], () => {
      dirty = true
      scrollFallback()
    })

    const onMonitorMouseDown = (e) => {
      // Keep focus on the input; don't let clicks blur it.
      if (e.target !== inputEl.value) {
        e.preventDefault()
        focusInput()
      }
    }

    // --- Command execution ---------------------------------------------------
    const submit = async () => {
      if (busy) return
      const cmd = input.value
      input.value = ''
      historyIndex = -1
      if (cmd.trim()) {
        if (history[history.length - 1] !== cmd) history.push(cmd)
      }
      push({ text: `${promptSymbol.value} ${cmd}`, kind: 'cmd' })
      if (!cmd.trim()) return

      busy = true
      const pending = { text: t('palette.running'), kind: 'dim' }
      push(pending)
      let result
      try {
        result = await run(cmd)
      } catch {
        result = { lines: [{ text: t('palette.error'), kind: 'err' }], action: null }
      } finally {
        busy = false
      }
      const idx = lines.value.indexOf(pending)
      if (idx !== -1) lines.value.splice(idx, 1)

      if (result.action === 'clear') {
        lines.value = []
        liveText.value = ''
      } else if (result.action === 'close') {
        close()
        return
      }
      if (result.lines?.length) {
        push(...result.lines)
        liveText.value = result.lines.map((l) => l.text).join('\n')
      }
      dirty = true
    }

    const recall = (dir) => {
      if (!history.length) return
      if (historyIndex === -1) historyIndex = history.length
      historyIndex = Math.min(history.length, Math.max(0, historyIndex + dir))
      input.value = historyIndex >= history.length ? '' : history[historyIndex]
      nextTick(() => {
        const el = inputEl.value
        if (el) el.setSelectionRange(el.value.length, el.value.length)
      })
    }

    const onKeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        submit()
      } else if (e.key === 'Tab') {
        e.preventDefault()
        input.value = complete(input.value)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        recall(-1)
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        recall(1)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        close()
      } else if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) {
        e.preventDefault()
        lines.value = []
        dirty = true
      }
    }

    // --- Global shortcut ----------------------------------------------------
    const onGlobalKeydown = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault()
        toggle()
      }
    }

    onMounted(() => {
      window.addEventListener('keydown', onGlobalKeydown)
      if (motionQuery) {
        if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange)
        else motionQuery.addListener(onMotionChange)
      }
    })

    onBeforeUnmount(() => {
      window.removeEventListener('keydown', onGlobalKeydown)
      if (motionQuery) {
        if (motionQuery.removeEventListener) motionQuery.removeEventListener('change', onMotionChange)
        else motionQuery.removeListener(onMotionChange)
      }
      teardownGl()
      source = null
      srcCtx = null
    })

    return {
      t,
      isOpen,
      close,
      input,
      lines,
      liveText,
      promptSymbol,
      reducedMotion,
      useFallback,
      monitorEl,
      screenEl,
      canvasEl,
      fallbackEl,
      inputEl,
      onKeydown,
      onMonitorMouseDown
    }
  }
}
</script>

<style scoped>
.palette-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(6, 10, 8, 0.72);
  backdrop-filter: blur(2px);
}

.palette-monitor {
  position: relative;
  width: min(900px, 92vw);
  height: min(560px, 80vh);
  padding: 34px 38px 52px;
  box-sizing: border-box;
  border-radius: 28px;
  background:
    linear-gradient(160deg, #d9d2bf 0%, #bdb49c 55%, #a39a82 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.5),
    inset 0 -4px 0 rgba(0, 0, 0, 0.18),
    0 30px 80px rgba(0, 0, 0, 0.6),
    0 0 60px rgba(80, 255, 140, 0.12);
  animation: crt-power-on 260ms ease-out both, bezel-glow 3.2s ease-in-out 260ms infinite;
}

.palette-screen {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 18px;
  overflow: hidden;
  background: #020503;
  box-shadow:
    inset 0 0 0 6px #2b2b28,
    inset 0 0 0 10px #1a1a18,
    inset 0 0 40px rgba(0, 0, 0, 0.9);
}

.palette-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.palette-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  caret-color: transparent;
  color: transparent;
  background: transparent;
  border: 0;
  outline: none;
  cursor: text;
  font-size: 16px; /* avoid iOS zoom */
}

.palette-fallback {
  position: absolute;
  inset: 0;
  padding: 22px 26px;
  overflow-y: auto;
  font-family: "IBM Plex Mono", "SF Mono", Menlo, monospace;
  font-size: 15px;
  line-height: 1.4;
  color: #6dff9a;
  white-space: pre-wrap;
  word-break: break-word;
  text-shadow: 0 0 6px rgba(109, 255, 154, 0.45);
}

.fb-ok { color: #b6ffc8; font-weight: 600; }
.fb-out { color: #6dff9a; }
.fb-warn { color: #ffe36d; }
.fb-err { color: #ff7a7a; font-weight: 600; }
.fb-dim { color: #2f9a55; }
.fb-cmd, .fb-prompt { color: #b6ffc8; }

.fb-cursor {
  display: inline-block;
  width: 0.6em;
  background: #b6ffc8;
}
.fb-cursor.blink { animation: cursor-blink 1.05s steps(1) infinite; }

.palette-brand {
  position: absolute;
  left: 44px;
  bottom: 16px;
  font: 600 11px/1 "IBM Plex Mono", "SF Mono", Menlo, monospace;
  letter-spacing: 0.18em;
  color: #6b6452;
}

.palette-led {
  position: absolute;
  right: 44px;
  bottom: 20px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #5dff8f;
  box-shadow: 0 0 8px #5dff8f;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@keyframes crt-power-on {
  0% { transform: scaleY(0.01) scaleX(0.6); filter: brightness(3); opacity: 0.4; }
  55% { transform: scaleY(0.04) scaleX(1); filter: brightness(2.5); opacity: 1; }
  100% { transform: scale(1); filter: brightness(1); opacity: 1; }
}

@keyframes bezel-glow {
  0%, 100% { box-shadow: inset 0 2px 0 rgba(255,255,255,0.5), inset 0 -4px 0 rgba(0,0,0,0.18), 0 30px 80px rgba(0,0,0,0.6), 0 0 60px rgba(80,255,140,0.12); }
  47% { box-shadow: inset 0 2px 0 rgba(255,255,255,0.5), inset 0 -4px 0 rgba(0,0,0,0.18), 0 30px 80px rgba(0,0,0,0.6), 0 0 64px rgba(80,255,140,0.17); }
  50% { box-shadow: inset 0 2px 0 rgba(255,255,255,0.5), inset 0 -4px 0 rgba(0,0,0,0.18), 0 30px 80px rgba(0,0,0,0.6), 0 0 56px rgba(80,255,140,0.09); }
}

@keyframes cursor-blink {
  50% { opacity: 0; }
}

.reduced-motion .palette-monitor { animation: none; }

@media (prefers-reduced-motion: reduce) {
  .palette-monitor, .fb-cursor.blink { animation: none; }
}

@media (max-width: 640px) {
  .palette-monitor { padding: 18px 18px 38px; border-radius: 18px; }
  .palette-brand { left: 22px; bottom: 12px; }
  .palette-led { right: 22px; bottom: 15px; }
}
</style>
