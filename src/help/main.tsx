import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/overpass'
import '../index.css'
import './help.css'
import { Help } from './Help'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Help />
  </StrictMode>,
)
