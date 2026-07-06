import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Suppress MapLibre GL JS AbortError spam from internal style-loader cleanup.
// This is a known upstream issue: when a map is destroyed (e.g. tab switch)
// the style loader fires AbortController.abort() which bubbles as an
// unhandled AbortError. The map itself is fine; this just cleans the console.
const _origError = console.error
console.error = (...args) => {
  const msg = args[0]
  if (
    msg instanceof Error &&
    msg.name === 'AbortError' &&
    typeof msg.stack === 'string' &&
    msg.stack.includes('maplibre-gl.js')
  ) {
    return
  }
  _origError.apply(console, args)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
