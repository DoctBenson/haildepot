import { Suspense } from "react"
import "./globals.css"
import { ToastProvider } from "../components/ui/Toast"
import { CurrentUserProvider } from "../lib/useCurrentUser"
import { SavedProvider } from "../components/saved/SavedProvider"
import BottomTabBar from "../components/nav/BottomTabBar"
import DesktopHeader from "../components/nav/DesktopHeader"

export const metadata = {
  title: "Hail Depot",
  description: "Find trusted tradespeople in Accra and Kasoa",
  applicationName: "HailDepot",
  appleWebApp: {
    capable: true,
    title: "HailDepot",
    statusBarStyle: "default",
  },
}

export const viewport = {
  themeColor: "#1F6F8B",
  viewportFit: "cover",
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <CurrentUserProvider>
            <SavedProvider>
              <Suspense fallback={null}>
                <DesktopHeader />
              </Suspense>
              {children}
              <Suspense fallback={null}>
                <BottomTabBar />
              </Suspense>
            </SavedProvider>
          </CurrentUserProvider>
        </ToastProvider>
      </body>
    </html>
  )
}
