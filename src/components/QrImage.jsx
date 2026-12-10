import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export default function QrImage({ value, size = 160 }) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    QRCode.toDataURL(value, { margin: 1, width: size * 2 }).then(setSrc)
  }, [value, size])
  return src ? <img src={src} width={size} height={size} alt={`QR code ${value}`} /> : <div style={{ width: size, height: size }} />
}
