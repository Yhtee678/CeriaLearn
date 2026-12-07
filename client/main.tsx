import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './styles/reference.css'
import './styles/production.css'

createRoot(document.getElementById('root')!).render(<App />)
