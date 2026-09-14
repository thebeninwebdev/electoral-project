"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function AppNavigation({
  links,
  label,
}: {
  links: string[][];
  label: string;
}) {
  const pathname = usePathname();
  const navigation = (
    <nav aria-label={label} className="flex flex-col gap-2">
      {links.map(([href, title]) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={
            "rounded border px-3 py-2.5 text-sm " +
            (pathname === href
              ? "border-emerald-300 bg-white/10 text-white"
              : "border-white/15 text-slate-200 hover:bg-white/10")
          }
        >
          {title}
        </Link>
      ))}
    </nav>
  );
  return (
    <>
      <div className="mt-6 hidden lg:block">{navigation}</div>
      <details className="mt-4 lg:hidden">
        <summary className="rounded border border-white/25 px-3 py-2.5 text-sm font-semibold">
          Navigation
        </summary>
        <div className="mt-3">{navigation}</div>
      </details>
    </>
  );
}
