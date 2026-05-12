import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Remove StrictMode for production-like behavior and cleaner GSAP lifecycle
createRoot(document.getElementById('root')).render(
    <App />
)
