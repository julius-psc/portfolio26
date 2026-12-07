import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import './index.css'
import App from './App.tsx'

const mq = window.matchMedia('(prefers-color-scheme: dark)')
const applyDark = (dark: boolean) => document.documentElement.classList.toggle('dark', dark)
applyDark(mq.matches)
mq.addEventListener('change', (e) => applyDark(e.matches))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Under the OS's reduced-motion setting, Motion drops transform and layout
        animation everywhere; opacity and colour still animate. */}
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
)
