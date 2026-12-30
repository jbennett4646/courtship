import { Castle } from "@/components/Castle";

// The homepage castle at night, for the top of the owner's desk.
export function DeskArt() {
  return (
    <>
      <svg className="absolute bottom-6 right-4 h-[92px] w-auto md:right-[max(16px,calc(50%-540px))] md:h-[134px]" viewBox="470 20 340 262" aria-hidden="true">
      <Castle windows={() => "#f2b83c"} />
      </svg>
      <svg className="absolute bottom-0 left-0 h-[58px] w-full" viewBox="0 180 1280 150" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 330V190C180 120 330 170 500 150S860 90 1010 140S1210 130 1280 110V330Z" fill="#0000"/>
      <path d="M0 330V260C220 200 420 262 640 268S1080 200 1280 250V330Z" fill="#6a1029"/>
      <path d="M0 330V300C260 262 480 318 700 306S1100 270 1280 302V330Z" fill="#a3213f"/>
      </svg>
    </>
  );
}
