import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './lib/install'
import './styles.css'
import { App } from './App'

// Held the test logs of step 1.
indexedDB.deleteDatabase('rafidain-training')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
