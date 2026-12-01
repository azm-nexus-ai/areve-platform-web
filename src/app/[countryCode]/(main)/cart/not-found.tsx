import type { Metadata } from "next"
import NotFoundPage from "@modules/common/components/not-found-page"
export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: false } }
export default NotFoundPage
