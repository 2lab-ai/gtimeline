(function () {
  'use strict'

  const page = 'https://2lab-ai.github.io/gtimeline/'
  const { origin, pathname } = window.location
  if (window.top !== window || origin + pathname !== page) return

  let referrer = ''
  if (document.referrer) {
    try {
      const url = new URL(document.referrer)
      if (url.protocol === 'https:' || url.protocol === 'http:') referrer = url.origin
    } catch { /* Ignore invalid referrers. */ }
  }

  // Keep Google's script and automatic listeners outside the viewer. Without
  // allow-same-origin, this frame cannot read the app's files, DOM or storage.
  // It needs a real address: from about:srcdoc Google's tag never sends the visit.
  const frame = document.createElement('iframe')
  frame.hidden = true
  frame.sandbox = 'allow-scripts'
  frame.referrerPolicy = 'origin' // the frame checks that this site embeds it
  frame.name = referrer
  frame.src = page + 'analytics/'
  document.body.appendChild(frame)
}())
