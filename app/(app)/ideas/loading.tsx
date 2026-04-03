import { Loader2 } from "lucide-react"

export default function IdeasLoading() {
  return (
    <div className="h-[calc(100vh-100px)] flex flex-col items-center justify-center space-y-4">
      <div className="relative">
        <Loader2 className="w-12 h-12 text-accent animate-spin" />
        <div className="absolute inset-0 bg-accent/20 blur-xl rounded-full animate-pulse" />
      </div>
      <h2 className="text-xl font-bold text-navy animate-pulse">Loading Ideas...</h2>
      <p className="text-slate-500 text-sm">Retrieving your business ideas</p>
    </div>
  )
}
