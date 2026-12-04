export default function LoadingAdminSection() {
  return (
    <section className="admin-panel admin-loading" role="status">
      <p>Открываем раздел…</p>
      <div aria-hidden="true"><span /><span /><span /></div>
    </section>
  );
}
