import Marquee from "react-fast-marquee";

const ITEMS = [
  "BROs don't let BROs skip launch days",
  "builderBRO v3.1",
  "npm start & ship it",
  "terminal-first",
  "spot me, bro",
];

export default function BroMarquee() {
  return (
    <div className="bg-[#FFD200] border-y-4 border-black py-3 select-none">
      <Marquee speed={45} gradient={false}>
        {ITEMS.concat(ITEMS).map((t, i) => (
          <span key={i} className="font-display uppercase text-2xl sm:text-3xl mx-6 flex items-center gap-6">
            {t}
            <span className="text-black">✦</span>
          </span>
        ))}
      </Marquee>
    </div>
  );
}
