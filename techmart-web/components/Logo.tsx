import Link from "next/link";

export default function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5">
      <span className="chamfer flex h-8 w-8 items-center justify-center bg-primary font-display text-base font-bold text-primary-fg">T</span>
      <span className="font-display text-xl font-bold tracking-wide text-ink max-[345px]:hidden">TECHMART</span>
    </Link>
  );
}
