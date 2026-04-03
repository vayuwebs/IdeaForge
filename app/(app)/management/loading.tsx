import { Loader2 } from "lucide-react"

export default function ManagementLoading() {
  return (
    <div className="h-[calc(100vh-100px)] flex flex-col items-center justify-center space-y-4">
      <div className="relative">
        <Loader2 className="w-12 h-12 text-accent animate-spin" />
        <div className="absolute inset-0 bg-accent/20 blur-xl rounded-full animate-pulse" />
      </div>
      <h2 className="text-xl font-bold text-navy animate-pulse">Loading Module...</h2>
      <p className="text-slate-500 text-sm">Please wait while we fetch your data</p>
    </div>
  )
}
