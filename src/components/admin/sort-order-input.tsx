"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export function SortOrderInput({ id, value, apiPath, extraBody = {} }: {
  id: string;
  value: number;
  apiPath: string;
  extraBody?: Record<string, unknown>;
}) {
  const router = useRouter();
  const [order, setOrder] = useState(String(value));
  const [savedOrder, setSavedOrder] = useState(value);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const pending = useRef(false);

  async function save() {
    if (pending.current) return;
    const number = Number(order);
    if (!order.trim() || !Number.isInteger(number)) {
      setStatus("error");
      return;
    }
    if (number === savedOrder) return;

    pending.current = true;
    setStatus("saving");
    try {
      const response = await fetch(`${apiPath}/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...extraBody, sortOrder: number }),
      });
      if (!response.ok) throw new Error();
      setSavedOrder(number);
      setStatus("saved");
      router.refresh();
    } catch {
      setStatus("error");
    } finally {
      pending.current = false;
    }
  }

  return (
    <div className="admin-sort-input">
      <input type="number" step={1} aria-label="Порядок на витрине" value={order}
        onChange={event => { setOrder(event.target.value); setStatus("idle"); }}
        readOnly={status === "saving"} onBlur={() => void save()} onKeyDown={event => {
          if (event.key === "Enter") { event.preventDefault(); void save(); }
        }} />
      <span role={status === "error" ? "alert" : "status"} data-error={status === "error" || undefined}>
        {status === "saved" ? "Сохранено" : status === "saving" ? "Сохраняем…" : status === "error" ? "Не сохранено. Проверьте число и нажмите Enter." : ""}
      </span>
    </div>
  );
}
