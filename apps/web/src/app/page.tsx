import { APP_INFO } from '@/config/app-info';

/** Trang tạm của Phase 2. Phase 3 thay bằng redirect tới /login hoặc /dashboard. */
export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">{APP_INFO.name}</h1>
        <p className="mt-2 text-muted-foreground">{APP_INFO.organization}</p>
      </div>
    </main>
  );
}
