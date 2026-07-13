import { useEffect } from "react";
import { Landing } from "./components/Landing";
import { NoticeBar } from "./components/NoticeBar";
import { ReviewBoard } from "./components/ReviewBoard";
import { TopBar } from "./components/TopBar";
import { useApp } from "./store";

export default function App() {
  const phase = useApp((s) => s.phase);
  const bootError = useApp((s) => s.bootError);
  const bootstrap = useApp((s) => s.bootstrap);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <NoticeBar />
      <main className="flex-1 flex flex-col">
        {bootError ? (
          <div className="m-auto max-w-md text-center py-24">
            <p className="font-display text-2xl mb-2">Server unreachable</p>
            <p className="text-ink-2">{bootError}</p>
            <p className="text-ink-3 text-sm mt-4 font-mono">pnpm dev · http://localhost:8787</p>
          </div>
        ) : phase === "boot" || phase === "loading" ? (
          <Loader />
        ) : phase === "landing" ? (
          <Landing />
        ) : (
          <ReviewBoard />
        )}
      </main>
    </div>
  );
}

function Loader() {
  return (
    <div className="m-auto py-32 text-center">
      <div className="inline-block h-10 w-10 rounded-full border-2 border-line-2 border-t-red animate-spin" />
      <p className="mt-4 text-ink-3 font-mono text-xs tracking-widest uppercase">
        Preparing the review room…
      </p>
    </div>
  );
}
