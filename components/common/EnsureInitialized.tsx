"use client"

import { useEffect } from "react"
import { usePortfolioStore } from "@/stores/portfolioStore"
import LoadingScreen from "@/components/common/LoadingScreen"

export default function EnsureInitialized({ children }: { children: React.ReactNode }) {
  const isInitialized = usePortfolioStore((s) => s.isInitialized)
  const initializePortfolio = usePortfolioStore((s) => s.initializePortfolio)

  useEffect(() => {
    if (!isInitialized) initializePortfolio()
  }, [isInitialized, initializePortfolio])

  // `isInitialized` is not persisted, so it is false on the server and on the
  // first client render alike: no hydration mismatch. Once it is true it stays
  // true for the session, so moving between themes no longer flashes the loader.
  if (!isInitialized) return <LoadingScreen />
  return <>{children}</>
}
