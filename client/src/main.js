import './lib/i18n.svelte.js'
import { mount } from 'svelte'
import './app.css'
import App from './App.svelte'
import { watchForUpdates } from './lib/update.js'
import { startTunnelProxy } from './lib/api.js'
import { preloadLook } from './lib/serverface.js'
import './lib/look.svelte.js'

watchForUpdates()
startTunnelProxy()
preloadLook()

const app = mount(App, {
  target: document.getElementById('app'),
})
document.getElementById('nebula-boot')?.remove()

export default app
