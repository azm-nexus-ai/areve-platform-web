import SkeletonOrderConfirmedHeader from "@modules/skeletons/components/skeleton-order-confirmed-header"
import SkeletonOrderInformation from "@modules/skeletons/components/skeleton-order-information"
import SkeletonOrderItems from "@modules/skeletons/components/skeleton-order-items"

const SkeletonOrderConfirmed = () => {
  return (
    <div aria-hidden="true" data-testid="order-receipt-loading" className="bg-areve-ivory py-6 min-h-[calc(100vh-64px)] motion-safe:animate-pulse">
      <div className="content-container flex justify-center">
        <div className="min-w-0 max-w-4xl h-full w-full py-10">
          <SkeletonOrderConfirmedHeader />

          <SkeletonOrderItems />

          <SkeletonOrderInformation />
        </div>
      </div>
    </div>
  )
}

export default SkeletonOrderConfirmed
