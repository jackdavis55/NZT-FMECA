import Link from "next/link";

export function Leaf({ className }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 32 32" className={className} fill="none">
    <path d="M29 2C22 9 12 5 6 13c-4 5-4 11-1 15 10 4 24-5 24-26Z" fill="currentColor" />
    <path d="M5 28c4-8 10-13 18-17" stroke="#0B2033" strokeWidth="2.2" strokeLinecap="round" />
  </svg>;
}

export function Brand() {
  return <Link href="/" className="brand"><Leaf />CaptureReliability</Link>;
}
