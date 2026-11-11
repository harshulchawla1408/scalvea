export function PageLoader() {
  return (
    <div
      className="fixed inset-0 z-[9999] min-h-screen flex flex-col items-center justify-center bg-[#111111] px-4 pointer-events-none"
      role="status"
      aria-label="Loading Scalvea"
    >
      <div className="relative flex flex-col items-center justify-center -mt-16">
        <div className="flex flex-col items-center text-center">
          <h1 className="text-[#F5F5F5] text-4xl md:text-5xl font-chillax font-medium tracking-normal select-none">
            Scalvea
          </h1>
          <p className="text-[#F5F5F5] text-[10px] md:text-xs font-chillax font-light uppercase tracking-[0.4em] mt-3 md:mt-4 select-none">
            CARE YOU DESERVE
          </p>
        </div>

        <div
          className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-48 sm:w-56 h-[2px] bg-white/15 overflow-hidden flex justify-center rounded-full"
          role="progressbar"
          aria-label="Loading page"
        >
          <div className="h-full w-full bg-[#F5F5F5] rounded-full animate-loading-line motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}

export default PageLoader;
