import Link from "next/link";
import { SettingsLink } from "./SettingsLink";
import { ThemeToggle } from "./ThemeToggle";

const links = [
  { href: "/", label: "Intake" },
  { href: "/inbox", label: "Batch Review" },
  { href: "/evaluation", label: "Evaluation" },
  { href: "/docs", label: "Docs" },
];

export function Nav() {
  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Intake Triage Agent
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Classification · Routing · Manual Review Gate
          </p>
        </div>
        <div className="flex items-center gap-1">
          <nav className="flex gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <ThemeToggle />
          <SettingsLink />
        </div>
      </div>
    </header>
  );
}
