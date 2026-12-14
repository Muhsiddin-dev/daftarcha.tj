/** Навори поёнии часпак барои тугмаи асосӣ (телефон). Дар компютер намоён нест — тугма дар дохили корт аст. */
export function ActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 space-y-2 border-t bg-card/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
      {children}
    </div>
  );
}
