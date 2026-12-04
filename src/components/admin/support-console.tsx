"use client";

import { AdminHeading } from "@/components/admin/admin-heading";
import { StoreIcon } from "@/components/store-icon";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { supportTopics } from "@/lib/support-topics";

type SupportStatus = "NEW" | "IN_PROGRESS" | "WAITING_CLIENT" | "CLOSED";

type SupportMessage = {
  id: string;
  role: "CLIENT" | "MANAGER";
  name: string;
  text: string;
  createdAt: string;
};

type SupportRequest = {
  id: string;
  number: string;
  topicId: string;
  topicTitle: string;
  customerName: string;
  phone: string;
  email: string;
  source: string;
  status: SupportStatus;
  assignedTo: string;
  lastMessage: string;
  unreadForManager: number;
  createdAt: string;
  updatedAt: string;
  messages: SupportMessage[];
};

type TopicCount = {
  id: string;
  title: string;
  count: number;
  unread: number;
};

const statusLabels: Record<SupportStatus, string> = {
  NEW: "Новое",
  IN_PROGRESS: "В работе",
  WAITING_CLIENT: "Ожидает клиента",
  CLOSED: "Закрыто",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function getStatusClass(status: SupportStatus) {
  if (status === "NEW") {
    return "border-blue-500/35 bg-blue-500/10 text-blue-400";
  }

  if (status === "IN_PROGRESS") {
    return "border-purple-500/35 bg-purple-500/10 text-purple-300";
  }

  if (status === "WAITING_CLIENT") {
    return "border-orange-500/35 bg-orange-500/10 text-orange-300";
  }

  return "border-green-500/35 bg-green-500/10 text-green-300";
}

export function SupportConsole() {
  const [activeTopicId, setActiveTopicId] = useState("all");
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [topicCounts, setTopicCounts] = useState<TopicCount[]>([]);
  const [selectedRequestNumber, setSelectedRequestNumber] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [showThread, setShowThread] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const thread = useRef<HTMLElement>(null);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);

  const filteredRequests = useMemo(() => {
    const trimmedQuery = query.trim().toLowerCase();

    return requests.filter((request) => {
      const matchesTopic = activeTopicId === "all" || request.topicId === activeTopicId;
      const matchesQuery =
        !trimmedQuery ||
        [
          request.number,
          request.topicTitle,
          request.customerName,
          request.phone,
          request.email,
          request.lastMessage,
          statusLabels[request.status],
        ]
          .join(" ")
          .toLowerCase()
          .includes(trimmedQuery);

      return matchesTopic && matchesQuery;
    });
  }, [activeTopicId, query, requests]);

  const selectedRequest = filteredRequests.find(request => request.number === selectedRequestNumber) ?? filteredRequests[0];
  const reply = selectedRequest ? replies[selectedRequest.number] ?? "" : "";

  function selectRequest(number: string) {
    setSelectedRequestNumber(number);
    setShowThread(true);
    setNotice("");
    requestAnimationFrame(() => {
      const panel = thread.current;
      panel?.focus({ preventScroll: true });
      const workspace = panel?.closest<HTMLElement>(".admin-inbox-workspace");
      if (workspace && workspace.clientWidth <= 660) panel?.scrollIntoView({ block: "start" });
    });
  }

  async function loadRequests(keepSelected = true) {
    const shouldShowInitialLoading = !keepSelected && requests.length === 0;

    if (shouldShowInitialLoading) {
      setIsLoading(true);
    }

    try {
      const [requestsResponse, topicsResponse] = await Promise.all([
        fetch("/api/support/requests", { cache: "no-store" }),
        fetch("/api/support/topics", { cache: "no-store" }),
      ]);

      if (!requestsResponse.ok || !topicsResponse.ok) throw new Error();
      const requestsData = (await requestsResponse.json()) as { requests: SupportRequest[] };
      const topicsData = (await topicsResponse.json()) as { counts: TopicCount[] };

      setLoadError(false);
      setRequests(requestsData.requests ?? []);
      setTopicCounts(topicsData.counts ?? []);

      if (!keepSelected || !selectedRequestNumber) {
        setSelectedRequestNumber(requestsData.requests?.[0]?.number ?? "");
      }
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadRequests(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      void loadRequests(true);
    }, 5000);

    return () => window.clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRequestNumber]);

  async function updateStatus(status: SupportStatus) {
    if (!selectedRequest || isUpdating) return;
    setIsUpdating(true);
    setNotice("");
    try {
      const response = await fetch(`/api/support/requests/${encodeURIComponent(selectedRequest.number)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error();
      await loadRequests(true);
    } catch {
      setNotice("Не удалось изменить статус. Попробуйте ещё раз.");
    } finally {
      setIsUpdating(false);
    }
  }

  async function sendReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedRequest || !reply.trim() || isSending) return;
    const number = selectedRequest.number;
    setIsSending(true);
    setNotice("");
    try {
      const response = await fetch(`/api/support/requests/${encodeURIComponent(number)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: reply.trim(), role: "MANAGER", name: "Менеджер Satin" }),
      });
      if (!response.ok) throw new Error();
      setReplies(current => current[number] === reply ? { ...current, [number]: "" } : current);
      await loadRequests(true);
    } catch {
      setNotice("Не удалось отправить ответ. Текст остался в поле.");
    } finally {
      setIsSending(false);
    }
  }

  const allCount = topicCounts.find((topic) => topic.id === "all");
  const newCount = requests.filter((request) => request.status === "NEW").length;
  const workCount = requests.filter((request) => request.status === "IN_PROGRESS").length;
  const unreadCount = requests.reduce((sum, request) => sum + request.unreadForManager, 0);

  return (
    <main className="admin-inbox">
      <div>
        <AdminHeading title="Обращения" description="Здесь можно ответить покупателю и изменить статус его обращения."
          actions={<><button type="button" className="admin-secondary-button" onClick={() => void loadRequests(true)}>Обновить</button><Link href="/help" className="admin-secondary-button" target="_blank" rel="noopener noreferrer"><StoreIcon name="external" />Страница помощи</Link></>} />
        {loadError && <p className="admin-alert admin-alert-error" role="alert">Не удалось обновить обращения. Нажмите «Обновить», чтобы попробовать ещё раз.</p>}

        <section className="admin-metrics" aria-label="Сводка по обращениям">
          <MetricCard label="Всего обращений" value={String(allCount?.count ?? requests.length)} />
          <MetricCard label="Новые" value={String(newCount)} />
          <MetricCard label="В работе" value={String(workCount)} />
          <MetricCard label="Непрочитанные" value={String(unreadCount)} highlight={unreadCount > 0} />
        </section>

        <div className="admin-inbox-workspace" data-thread={showThread && Boolean(selectedRequest) || undefined}>
          <div className="admin-inbox-list">
            <section className="admin-panel">
              <div className="admin-inbox-filters">
                <label className="admin-field">Поиск обращений<input type="search" value={query} onChange={event => { setQuery(event.target.value); setShowThread(false); }} placeholder="Номер, клиент или текст" /></label>
                <label className="admin-field">Тема<select value={activeTopicId} onChange={event => { setActiveTopicId(event.target.value); setShowThread(false); }}>
                  <option value="all">Все темы</option>
                  {topicCounts.filter(topic => topic.id !== "all").map(topic => <option value={topic.id} key={topic.id}>{topic.title} ({topic.count})</option>)}
                </select></label>
              </div>
            </section>
          <section className="admin-panel">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2>
                  {activeTopicId === "all"
                    ? "Все обращения"
                    : supportTopics.find((topic) => topic.id === activeTopicId)?.shortTitle ?? "Тема"}
                </h2>
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-sm text-white/70">{filteredRequests.length}</span>
            </div>

            <div className="admin-inbox-conversations">
              {isLoading && <p className="admin-empty" role="status">Загружаем обращения…</p>}
              {!isLoading && filteredRequests.length === 0 ? (
                <EmptyState title={query || activeTopicId !== "all" ? "Ничего не найдено" : "Обращений пока нет"} text={query || activeTopicId !== "all" ? "Проверьте поиск или выберите другую тему." : "Когда клиент напишет в поддержку, чат появится здесь."} />
              ) : null}

              {filteredRequests.map((request) => {
                const isSelected = request.number === selectedRequest?.number;

                return (
                  <button
                    key={request.id}
                    type="button"
                    onClick={() => selectRequest(request.number)}
                    aria-pressed={isSelected}
                    className={`rounded-[22px] border p-4 text-left transition-colors ${
                      isSelected
                        ? "border-blue-500/60 bg-blue-500/15"
                        : "border-white/10 bg-black/10 hover:border-blue-500/35 hover:bg-blue-500/10"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-blue-300">{request.number}</span>
                          {request.unreadForManager > 0 ? (
                            <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">
                              {request.unreadForManager}
                            </span>
                          ) : null}
                        </div>
                        <h3 className="mt-2 text-lg font-bold tracking-[-0.035em]">{request.topicTitle}</h3>
                      </div>

                      <span className={`rounded-full border px-3 py-1 text-xs ${getStatusClass(request.status)}`}>
                        {statusLabels[request.status]}
                      </span>
                    </div>

                    <p className="mt-3 text-sm font-medium text-white/80">{request.customerName}</p>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/55">{request.lastMessage}</p>
                    <div className="mt-3 flex items-center justify-between text-xs text-white/35">
                      <span>{request.source}</span>
                      <span>{formatDate(request.updatedAt)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
          </div>

          <section className="admin-panel admin-inbox-thread" ref={thread} tabIndex={-1} aria-label="Диалог">
            <button type="button" className="admin-secondary-button admin-inbox-back" onClick={() => { setShowThread(false); setNotice(""); }}>К списку обращений</button>
            {selectedRequest ? (
              <div className="flex flex-col">
                <div className="flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <h2 className="text-3xl font-bold tracking-[-0.045em]">{selectedRequest.topicTitle}</h2>
                    <p className="mt-2 text-sm text-white/55">
                      {selectedRequest.number} · {selectedRequest.customerName} · {selectedRequest.phone}
                    </p>
                  </div>

                  <span className={`w-fit rounded-full border px-4 py-2 text-sm ${getStatusClass(selectedRequest.status)}`}>
                    {statusLabels[selectedRequest.status]}
                  </span>
                </div>

                <details className="admin-inbox-details"><summary>Контакты и детали</summary><div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <InfoBox label="Клиент" value={selectedRequest.customerName} />
                  <InfoBox label="Телефон" value={selectedRequest.phone} />
                  <InfoBox label="E-mail" value={selectedRequest.email} />
                  <InfoBox label="Источник" value={selectedRequest.source} />
                  <InfoBox label="Менеджер" value={selectedRequest.assignedTo} />
                  <InfoBox label="Дата" value={formatDate(selectedRequest.createdAt)} />
                </div></details>

                <div className="mt-5 flex-1 rounded-[22px] border border-white/10 bg-black/10 p-4">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 className="font-bold">Чат обращения</h3>
                    <Link
                      href={`/nz-console/support/${selectedRequest.number}`}
                      className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium transition-colors hover:border-blue-500/40 hover:bg-blue-500/10"
                    >
                      Открыть полностью
                    </Link>
                  </div>

                  <div className="max-h-[430px] space-y-3 overflow-y-auto pr-1">
                    {selectedRequest.messages.map((message) => (
                      <div key={message.id} className={`flex ${message.role === "MANAGER" ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            message.role === "MANAGER" ? "bg-blue-600/35 text-white" : "bg-white/8 text-white/85"
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between gap-4 text-xs text-white/45">
                            <span>{message.name}</span>
                            <span>{formatDate(message.createdAt)}</span>
                          </div>
                          {message.text}
                        </div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={sendReply} className="admin-inbox-compose">
                    <input
                      value={reply}
                      onChange={event => setReplies(current => ({ ...current, [selectedRequest.number]: event.target.value }))}
                      aria-label="Ответ клиенту" placeholder="Напишите ответ"
                      className="h-12 flex-1 rounded-xl border border-white/10 bg-black/20 px-5 text-sm text-white outline-none placeholder:text-white/35 focus:border-blue-500/50"
                    />
                    <button
                      type="submit"
                      disabled={!reply.trim() || isSending}
                      className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Отправить
                    </button>
                  </form>
                </div>

                {notice && <p className="admin-alert admin-alert-error" role="alert">{notice}</p>}
                <div className="admin-inbox-status-actions">
                  <button type="button" disabled={isUpdating || selectedRequest.status === "IN_PROGRESS"} onClick={() => void updateStatus("IN_PROGRESS")} className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium transition-colors hover:bg-blue-500">
                    В работу
                  </button>
                  <button type="button" disabled={isUpdating || selectedRequest.status === "WAITING_CLIENT"} onClick={() => void updateStatus("WAITING_CLIENT")} className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium transition-colors hover:border-orange-400/40 hover:bg-orange-500/10">
                    Ожидает клиента
                  </button>
                  <button type="button" disabled={isUpdating || selectedRequest.status === "NEW"} onClick={() => void updateStatus("NEW")} className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium transition-colors hover:border-blue-400/40 hover:bg-blue-500/10">
                    Новое
                  </button>
                  <button type="button" disabled={isUpdating || selectedRequest.status === "CLOSED"} onClick={() => void updateStatus("CLOSED")} className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium transition-colors hover:border-green-400/40 hover:bg-green-500/10">
                    Закрыть
                  </button>
                </div>
              </div>
            ) : (
              <EmptyState title="Выберите обращение" text="Откроется переписка и действия по обращению." />
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function MetricCard({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-[24px] border p-6 ${highlight ? "border-red-500/45 bg-red-500/10" : "border-white/10 bg-white/[0.035]"}`}>
      <div className="text-sm text-white/50">{label}</div>
      <div className={`mt-4 text-4xl font-bold tracking-[-0.05em] ${highlight ? "text-red-300" : "text-white"}`}>{value}</div>
    </div>
  );
}

function InfoBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/10 p-4">
      <div className="text-xs text-white/40">{label}</div>
      <div className="mt-2 font-semibold">{value || "Не указано"}</div>
    </div>
  );
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-black/10 p-5 text-center">
      <div className="font-semibold text-white/80">{title}</div>
      <p className="mt-2 text-sm leading-relaxed text-white/45">{text}</p>
    </div>
  );
}
