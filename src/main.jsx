import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import { useGame } from './store/gameStore.js'
import { input } from './game/controls/input.js'
import { shared } from './game/engine/shared.js'
import { registry } from './game/zombies/registry.js'
import { cur, MAPS } from './game/missions/index.js'

window.__ks = { useGame, input, shared, registry, cur, MAPS } // read by the browser QA script (tests/browser.mjs)
createRoot(document.getElementById('root')).render(<App />)
