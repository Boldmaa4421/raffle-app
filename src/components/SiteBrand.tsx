// Сайтын лого + нэр (нүүр хуудас, азтангууд хуудсанд)
export default function SiteBrand() {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <img
        src="/logo-azyn-joloo.png"
        alt="Азын Жолоо Атга"
        width={56}
        height={56}
        className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-full object-cover ring-2 ring-[#FFD700]/40 shadow-[0_6px_24px_rgba(255,215,0,0.25)]"
      />
      <div className="font-extrabold tracking-tight leading-tight">
        <span className="text-white/75 text-sm sm:text-base">Follow дараад </span>
        <span className="text-[#FFD700] text-base sm:text-lg">Азын Жолоогоо Атга</span>
      </div>
    </div>
  );
}
