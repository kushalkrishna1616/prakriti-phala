import { Skeleton } from "@/components/ui/skeleton";

export default function ProductLoading() {
  return (
    <div className="bg-ivory-100 py-12">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 xl:px-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <Skeleton className="lg:col-span-7 aspect-[4/5] w-full" />
          <div className="lg:col-span-5 space-y-5">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-10 w-44" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-44 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
