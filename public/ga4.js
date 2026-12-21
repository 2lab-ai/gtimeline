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
  const frame = document.createElement('iframe')
  frame.hidden = true
  frame.sandbox = 'allow-scripts'
  frame.referrerPolicy = 'no-referrer'
  const measurementId = 'G-R7C8CHD45C'
  frame.srcdoc = `<!doctype html>
<meta name="referrer" content="no-referrer">
<base href="${page}">
<title>gtimeline</title>
<script>
  var dataLayer = []
  function gtag() { dataLayer.push(arguments) }
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied',
  })
  gtag('js', new Date())
  gtag('config', '${measurementId}', {
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    page_location: '${page}', page_title: 'gtimeline', page_referrer: ${JSON.stringify(referrer)},
  })
  gtag('event', 'page_view', { send_to: '${measurementId}' })
</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=${measurementId}"></script>`
  document.body.appendChild(frame)
}())
