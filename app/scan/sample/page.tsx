import { Caveat } from "next/font/google";

const hand = Caveat({ subsets: ["latin"], weight: ["500", "700"] });

// A realistic handwritten marks sheet for the O/L Maths class (names match real students, some abbreviated).
const ROWS: [string, string][] = [
  ["Senuk Fernando", "38"],
  ["Dilmi Fernando", "42"],
  ["Dinuka Silva", "17"],
  ["Yasiru Thevarajah", "33"],
  ["Ilham W.", "45"],
  ["Arjun Mohideen", "29"],
  ["Mathusan Rajapaksha", "36"],
  ["Vihanga S.", "ab"],
  ["Navodya Senanayake", "44"],
  ["Zaid Ekanayake", "14"],
  ["Abinaya Herath", "39"],
  ["Lasith de Silva", "31"],
];

export default async function SampleSheet({ searchParams }: PageProps<"/scan/sample">) {
  const { kind } = (await searchParams) as { kind?: string };
  const attendance = kind === "attendance";
  return (
    <div className="grid min-h-[80vh] place-items-center bg-[#d9d4c7] p-8 print:bg-white" id="sheet-wrap">
      <div
        id="sheet"
        className={`${hand.className} relative w-[620px] rotate-[-1.2deg] bg-[#fdfbf4] px-12 py-10 text-[#1d2b6b] shadow-[0_20px_40px_-12px_rgba(0,0,0,0.45)]`}
        style={{ backgroundImage: "repeating-linear-gradient(transparent 0 33px, #b9c7e6 33px 34px)", backgroundPositionY: "92px" }}
      >
        <div className="absolute inset-y-0 left-10 w-px bg-[#e8a3a3]" />
        <div className="text-4xl font-bold">{attendance ? "O/L Maths — Attendance" : "O/L Maths — Quiz 9: Algebra"}</div>
        <div className="mb-3 flex justify-between text-2xl">
          <span>Date: 25/11/2026</span>
          <span>{attendance ? "Wednesday" : "Marks out of 50"}</span>
        </div>
        <ol className="text-[27px] leading-[34px]">
          {ROWS.map(([n, s], i) => (
            <li key={n} className="flex justify-between pr-6" style={{ transform: `rotate(${((i * 37) % 5) * 0.25 - 0.5}deg)` }}>
              <span>{i + 1}. {n}</span>
              <span className="font-bold">{attendance ? (s === "ab" || Number(s) < 20 ? "✗" : "✓") : s}</span>
            </li>
          ))}
        </ol>
        <div className="mt-4 text-right text-2xl">— Sir</div>
      </div>
    </div>
  );
}
