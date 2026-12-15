import React from 'react'
import { createRoot } from 'react-dom/client'
import { QRCodeSVG } from 'qrcode.react'

for (const node of document.querySelectorAll('[data-url]')) {
  createRoot(node).render(<QRCodeSVG value={node.dataset.url} size={154} marginSize={4} />)
}
