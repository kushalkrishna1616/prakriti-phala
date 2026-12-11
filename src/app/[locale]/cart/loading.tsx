export default function CartLoading() {
  return (
    <div className="bg-ivory-100 py-10 sm:py-16 animate-pulse">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 xl:px-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-[12px] bg-ivory-200 border border-ivory-300"
            />
          ))}
        </div>
        <div className="lg:col-span-4 h-72 rounded-[14px] bg-ivory-200 border border-ivory-300" />
      </div>
    </div>
  );
}
