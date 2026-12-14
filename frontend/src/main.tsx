import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const entry = import.meta.env.MODE === 'portfolio'
  ? import('./PublicDemo.tsx')
  : import('./App.tsx')

void entry.then(({ default: App }) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
