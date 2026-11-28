import { AppShell } from "@/components/AppShell";

export default function HomePage() {
  return (
    <AppShell>
      <div
        data-testid="home-blank-content"
        aria-label="Home"
        className="flex-1"
      />
    </AppShell>
  );
}
