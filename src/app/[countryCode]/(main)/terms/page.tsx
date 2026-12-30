import type { Metadata } from "next"
import PolicyDocument from "@modules/common/components/policy-document"
export const metadata: Metadata = { title: "Terms" }
export default function PolicyPage() { return <PolicyDocument kind="terms" /> }
