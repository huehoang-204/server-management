import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Dashboard' };

/** Trang tạm — nội dung dashboard (server card, biểu đồ, active users) làm ở Phase 6–7. */
export default function DashboardPage() {
  return (
    <section>
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Nội dung giám sát server sẽ được bổ sung ở các phase tiếp theo.
      </p>
    </section>
  );
}
