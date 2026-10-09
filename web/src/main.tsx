import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App'

// Mount our React page into the root element in index.html.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
