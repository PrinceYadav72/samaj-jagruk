import Link from "next/link";

const flow = [
  { step: "01", label: "Upload", detail: "FIR, notice, agreement, order — PDF, photo, or text." },
  { step: "02", label: "Understand", detail: "Facts, parties, timeline, and the legal issues at stake." },
  { step: "03", label: "Weigh", detail: "Potential strengths, weaknesses, and evidence gaps — sourced, not guessed." },
  { step: "04", label: "Hand off", detail: "A structured case file your advocate can act on in minutes, not hours." },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-paper text-ink">
      {/* Nav */}
      <header className="max-w-6xl mx-auto flex items-center justify-between px-6 py-6">
        <div className="font-display text-lg tracking-tight">
          Case<span className="text-brass italic">Companion</span>
        </div>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/login" className="hover:text-brass transition-colors">
            Log in
          </Link>
          <Link
            href="/register"
            className="border border-ink px-4 py-2 rounded-seal hover:bg-ink hover:text-paper transition-colors"
          >
            Create an account
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-16 pb-24 grid md:grid-cols-2 gap-16 items-center">
        <div>
          <p className="uppercase tracking-[0.2em] text-xs text-brass mb-5">
            Before you meet a lawyer
          </p>
          <h1 className="font-display text-5xl md:text-6xl leading-[1.05] mb-6">
            Understand your case,
            <br />
            <span className="italic text-brass">before</span> you walk in.
          </h1>
          <p className="text-base md:text-lg text-ink/70 max-w-md mb-8 leading-relaxed">
            Upload your documents. See the facts, the law, the precedents, and
            what's missing — in plain language, with every source you can
            check yourself.
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="/register"
              className="bg-ink text-paper px-6 py-3 rounded-seal text-sm hover:bg-brass transition-colors"
            >
              Start your case file
            </Link>
            <Link
              href="/login"
              className="text-sm underline decoration-line underline-offset-4 hover:text-brass"
            >
              I already have an account
            </Link>
          </div>
          <p className="text-xs text-ink/50 mt-8 max-w-md">
            AI-generated legal information for case preparation only. Not a
            substitute for advice from a licensed advocate.
          </p>
        </div>

        {/* Signature element: layered case-file stack with verified/unverified stamps */}
        <div className="relative h-[420px] hidden md:block">
          <div className="absolute right-10 top-6 w-64 seal-ring">
            <div className="w-16 h-16 rounded-full border-2 border-brass flex items-center justify-center rotate-[-8deg] mx-auto">
              <span className="font-display italic text-xs text-brass text-center leading-tight">
                case
                <br />
                sealed
              </span>
            </div>
          </div>

          <div className="absolute left-0 top-24 w-72 bg-white border border-line rounded-seal shadow-sm p-5 rotate-[-4deg]">
            <p className="text-[10px] uppercase tracking-widest text-ink/40 mb-2">Precedent</p>
            <p className="font-display text-sm leading-snug mb-3">
              Supreme Court, 2019 — limitation principle
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-sage">
              ● Source verified
            </span>
          </div>

          <div className="absolute left-16 top-52 w-72 bg-white border border-line rounded-seal shadow-md p-5 rotate-[3deg]">
            <p className="text-[10px] uppercase tracking-widest text-ink/40 mb-2">Evidence gap</p>
            <p className="font-display text-sm leading-snug mb-3">
              Possession proof not yet uploaded
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-rust">
              ● Missing
            </span>
          </div>

          <div className="absolute left-8 top-[280px] w-72 bg-ink text-paper rounded-seal shadow-lg p-5 rotate-[-2deg]">
            <p className="text-[10px] uppercase tracking-widest text-paper/50 mb-2">Applicable law</p>
            <p className="font-display text-sm leading-snug">
              IPC §420 <span className="text-brass">→</span> BNS §318
            </p>
            <p className="text-[11px] text-paper/60 mt-2">
              Depends on offence date — verify with counsel.
            </p>
          </div>
        </div>
      </section>

      {/* Flow — a real sequence, numbering earns its place */}
      <section className="border-t border-line bg-white">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <h2 className="font-display text-2xl mb-12">How a case file gets built</h2>
          <div className="grid md:grid-cols-4 gap-10">
            {flow.map((f) => (
              <div key={f.step} className="border-t border-brass pt-4">
                <p className="font-display italic text-brass text-sm mb-2">{f.step}</p>
                <p className="font-display text-lg mb-2">{f.label}</p>
                <p className="text-sm text-ink/60 leading-relaxed">{f.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust layer */}
      <section className="max-w-6xl mx-auto px-6 py-20 grid md:grid-cols-2 gap-16 items-center">
        <div>
          <h2 className="font-display text-2xl mb-4">
            Every citation is checked before it's shown to you.
          </h2>
          <p className="text-ink/70 leading-relaxed mb-6">
            If a law or judgment can't be traced to a real, verifiable
            source, it doesn't appear in your case file — full stop. No
            invented citations, no fabricated precedent.
          </p>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sage" /> Verified source — shown with citation
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rust" /> Unverifiable — withheld, not guessed
            </li>
          </ul>
        </div>
        <div className="bg-ink text-paper rounded-seal p-8">
          <p className="text-xs uppercase tracking-widest text-brass mb-4">
            Always on every case file
          </p>
          <p className="font-display italic text-lg leading-relaxed">
            "This is AI-generated legal information, not legal advice.
            Please consult a licensed advocate before taking any action."
          </p>
        </div>
      </section>

      <footer className="border-t border-line py-10">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-ink/50">
          <span>AI Case Companion — a preparation tool, not a law firm.</span>
          <span>India</span>
        </div>
      </footer>
    </main>
  );
}
