import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChartNoAxesColumnIncreasing, Check, ClipboardList, Factory, RefreshCw, Search, Settings, Wrench } from "lucide-react";
import { Brand, Leaf } from "@/components/brand";

const process = [
  { icon: Settings, label: "Define", detail: "Plant, systems, assets and functions" },
  { icon: Search, label: "Analyse", detail: "Failure modes, causes and effects" },
  { icon: ChartNoAxesColumnIncreasing, label: "Rank", detail: "Severity, likelihood and detection" },
  { icon: Wrench, label: "Mitigate", detail: "Controls, SPVs and maintenance" },
  { icon: RefreshCw, label: "Maintain & Review", detail: "Track actions, review and update" },
];

export default function Home() {
  return <>
    <header className="landing-header" id="home"><div className="landing-wrap landing-nav">
      <Brand /><nav aria-label="Landing"><a href="#home">Home</a><a href="#process">Process</a><Link href="/assets">Systems</Link><a href="#outcomes">Outcomes</a></nav>
    </div></header>
    <main id="main">
      <div className="landing-banner"><div className="landing-wrap">
        <Image src="/images/plant-banner.webp" alt="" fill sizes="(min-width: 1280px) 680px, 65vw" />
        <p>Net Zero Carbon Capture FMECA System</p>
      </div></div>
      <section className="hero">
        <div className="landing-wrap hero-inner">
          <div className="hero-photo"><Image src="/images/plant-hero-hd.webp" alt="Illustrative carbon capture equipment and pipework" fill priority sizes="(max-width: 650px) 100vw, 55vw" /></div>
          <div className="hero-copy">
            <h1>FMECA for a<br />Net Zero Carbon<br />Capture Plant</h1>
            <p>A practical Failure Modes, Effects and Criticality Analysis (FMECA) system for a fictional Net Zero Teesside-inspired facility, from amine capture and CO₂ stripping to treatment, compression and supporting utilities.</p>
            <Link className="button" href="/dashboard">Explore the FMECA System <ArrowRight size={17} aria-hidden="true" /></Link>
            <p className="fiction">Fictional demonstration data · Illustrative imagery</p>
          </div>
        </div>
      </section>
      <div className="landing-wrap landing-content">
        <section className="info-panel blue"><span className="info-icon"><ClipboardList /></span><div><h2>What is this app?</h2><p>Build and maintain a plant-wide FMECA, identify single-point vulnerabilities and define preventive and condition monitoring tasks.</p></div></section>
        <section className="process" id="process"><h2>The Process</h2><ol>{process.map(({ icon: Icon, label, detail }) => <li key={label}><span><Icon aria-hidden="true" /></span><strong>{label}</strong><small>{detail}</small></li>)}</ol></section>
        <section className="info-panel mint"><span className="info-icon"><Leaf /></span><div><h2>Why it matters</h2><ul>{["Reduce unplanned outages and capture loss", "Target maintenance for critical plant equipment", "Support safer, more reliable plant operation"].map((item) => <li key={item}><Check />{item}</li>)}</ul></div></section>
        <section className="info-panel blue" id="outcomes"><span className="info-icon"><ChartNoAxesColumnIncreasing /></span><div><h2>Outcomes</h2><ul>{["A living, linked FMECA and critical component register", "A risk-based PM and CM programme with task intervals", "Visibility of risks, actions and assessment coverage"].map((item) => <li key={item}><Check />{item}</li>)}</ul></div></section>
      </div>
    </main>
    <footer className="landing-footer"><div className="landing-wrap">
      {[
        { icon: Factory, label: "Plant Scope", detail: "Capture, treatment, export and utilities", href: "/assets" },
        { icon: Settings, label: "FMECA Methodology", detail: "Assess failure modes and criticality", href: "/methodology" },
        { icon: Wrench, label: "Maintenance", detail: "PM and CM schedules", href: "/maintenance" },
        { icon: ChartNoAxesColumnIncreasing, label: "Risk & Reliability", detail: "Prioritised risks and actions", href: "/risk-matrix" },
        { icon: Leaf, label: "Net Zero Outcomes", detail: "Coverage and engineering reports", href: "/reports" },
      ].map(({ icon: Icon, label, detail, href }) => <Link key={href} href={href}><Icon /><span><strong>{label}</strong><small>{detail}</small></span></Link>)}
    </div></footer>
  </>;
}
