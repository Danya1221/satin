"use client";

import Link from "next/link";
import { StoreIcon } from "@/components/store-icon";

export default function AdminSectionError({ reset }: { reset: () => void }) {
  return (
    <section className="admin-panel admin-section-error" aria-labelledby="admin-error-title">
      <StoreIcon name="alert" />
      <h1 id="admin-error-title">Раздел не открылся</h1>
      <p>Попробуйте загрузить его ещё раз или вернитесь к обзору магазина.</p>
      <div className="admin-heading-actions">
        <button type="button" className="admin-primary-button" onClick={reset}>Повторить</button>
        <Link href="/nz-console" className="admin-secondary-button">К обзору</Link>
      </div>
    </section>
  );
}
