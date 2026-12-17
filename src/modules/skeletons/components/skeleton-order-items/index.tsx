const SkeletonOrderItems = () => (
  <div className="flex flex-col gap-y-4 border-y border-gray-200 py-10">
    {[0, 1, 2].map(row => (
      <div key={row} className="grid grid-cols-[minmax(0,22%)_minmax(0,1fr)] items-start gap-x-4 small:grid-cols-[122px_minmax(0,1fr)]">
        <div className="aspect-[29/34] w-full bg-areve-sand/50" />
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-y-2">
            <div className="h-6 w-full max-w-48 bg-areve-sand/50" />
            <div className="h-4 w-1/2 max-w-24 bg-areve-sand/50" />
            <div className="h-4 w-2/3 max-w-32 bg-areve-sand/50" />
          </div>
          <div className="h-6 w-1/3 max-w-32 bg-areve-sand/50" />
        </div>
      </div>
    ))}
  </div>
)

export default SkeletonOrderItems
