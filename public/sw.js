self.addEventListener('push', (event) => {
  const { title, body, urgent } = event.data.json()
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/icon-192.png',
      tag: 'sikad-ride',
      renotify: urgent,
    }),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((pages) => pages[0]?.focus() ?? clients.openWindow('/')),
  )
})
