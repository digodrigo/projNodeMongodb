import './styles/theme.scss'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

// Monta o React no elemento #root do index.html. StrictMode ajuda a detectar problemas no desenvolvimento.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)