import { BenchmarkPanel } from "@/components/BenchmarkPanel";
import { LlmSettingsForm } from "@/components/LlmSettingsForm";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function SettingsPage() {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Settings
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Configure application preferences.
        </p>
      </div>

      <div className="space-y-4">
        <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Appearance
          </h3>
          <div className="mt-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Theme
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Switch between light and dark mode. Your preference is saved in
                this browser.
              </p>
            </div>
            <ThemeToggle />
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            LLM Connector
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Configure a cloud or local OpenAI-compatible model provider. Triage
            still uses the deterministic classifier until LLM wiring is enabled.
          </p>
          <div className="mt-4">
            <LlmSettingsForm />
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Model Benchmark
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Compare detected local models on classification accuracy and speed.
            Use the recommendation to pick the best model for triage
            classification.
          </p>
          <div className="mt-4">
            <BenchmarkPanel />
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Application
          </h3>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Classifier</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">
                rules-v1.0.0
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Storage</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">
                SQLite (data/app.db)
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">
                Auto-Route Threshold
              </dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">
                75% confidence
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
