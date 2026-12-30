"use client"

import { createContext, useContext } from "react"
import { type Language, translator } from "./util/market"

const LanguageContext = createContext<Language>("en")
export function LanguageProvider({ value, children }: { value: Language; children: React.ReactNode }) {
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
export const useText = () => translator(useContext(LanguageContext))

export function Copy({ en, de }: { en: string; de: string }) {
  const t = useText()
  return <>{t(en, de)}</>
}
