export default function LocaleHomeLoading() {
  return (
    <div className="bg-ivory-100 py-10 sm:py-16 animate-pulse">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 xl:px-12 space-y-10">
        <div className="h-64 sm:h-80 rounded-[16px] bg-ivory-200 border border-ivory-300" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[4/5] rounded-[14px] bg-ivory-200 border border-ivory-300"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
