import "./globals.css"
import { ToastProvider } from "../components/ui/Toast"

export const metadata = {
  title: "Hail Depot",
  description: "Find trusted tradespeople in Accra and Kasoa",
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  )
}