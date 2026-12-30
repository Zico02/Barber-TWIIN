import { Ornament } from "@/components/brand/Logo";

export function PageHero({ eyebrow, title, text, children }: { eyebrow: string; title: string; text?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="marble border-b border-hair px-4 pb-9 pt-24 text-center sm:px-6 sm:pb-16 sm:pt-32 md:pb-20 md:pt-40">
      <div className="container-x animate-rise">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mx-auto mt-3 max-w-3xl font-serif text-[2rem] font-medium leading-[1.08] sm:mt-4 sm:text-6xl">{title}</h1>
        <Ornament className="mt-4 sm:mt-6" />
        {text && <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-ivory-muted sm:mt-6 sm:text-lg">{text}</p>}
        {children}
      </div>
    </section>
  );
}
