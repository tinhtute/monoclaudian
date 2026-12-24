import { getAssetUrls } from '@tldraw/assets/selfHosted'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { Tldraw, serializeTldrawJson } from 'tldraw'
import 'tldraw/tldraw.css'
window.serializeTldrawJson = serializeTldrawJson
function App() {
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Tldraw
        hideUi
        assetUrls={getAssetUrls()}
        onMount={(e) => {
          window.editor = e
        }}
      />
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
