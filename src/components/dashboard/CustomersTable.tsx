"use client";
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Phone, Archive, EyeOff, Trash2, ArchiveRestore, Gift, UserPlus, Pencil } from "lucide-react";
import type { AppointmentStatus, Customer } from "@/lib/domain/types";
import { formatPhone, whatsappLink, phoneMatches } from "@/lib/domain/phone";
import { formatDH } from "@/lib/domain/pricing";
import { formatDateShort } from "@/lib/domain/time";
import { anonymizeCustomerAction, archiveCustomerAction, deleteCustomerAction, updateCustomerAction } from "@/actions/admin";
import { useI18n } from "@/lib/i18n/client";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog, Dialog } from "@/components/ui/Dialog";
import { EmptyState, StatusBadge } from "@/components/ui";
import { WhatsAppIcon } from "@/components/brand/SocialIcons";
import { createCustomerAction, findLoyaltyCustomerAction } from "@/actions/loyalty";
import { ScanCard } from "@/components/dashboard/ScanCard";
import { LoyaltyPanel } from "@/components/loyalty/LoyaltyPanel";
import { Field } from "@/components/ui";

export interface CustomerRow {
  customer: Customer;
  visits: number;
  spending: number;
  lastVisit: string | null;
  cancellations: number;
  lateCancellations: number;
  noShows: number;
  preferredBarber: string | null;
  preferredServices: string[];
  history: { id: string; date: string; status: AppointmentStatus; services: string; barber: string; amount: number; note: string | null }[];
}

export function CustomersTable({
  rows,
  canArchive,
  canDelete,
  showSpending,
  showArchived,
  initialCardCustomerId = null,
}: {
  rows: CustomerRow[];
  canArchive: boolean;
  canDelete: boolean;
  showSpending: boolean;
  showArchived: boolean;
  /** Opened from a scanned loyalty QR code (/dashboard/clients?carte=TW-XXXXX). */
  initialCardCustomerId?: string | null;
}) {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<CustomerRow | null>(null);
  const [cardFor, setCardFor] = useState<string | null>(initialCardCustomerId);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [deleting, setDeleting] = useState<Customer | null>(null);
  const [finding, startFind] = useTransition();
  // Search box: a card code (TW-XXXXX) or a phone number opens the loyalty card directly.
  const findCard = () =>
    startFind(async () => {
      const r = await findLoyaltyCustomerAction(q);
      if (!r.ok) return toast("error", r.message);
      if (!r.data) return toast("error", "Aucun client avec ce code ou ce numéro. Créez-le avec « Nouveau client ».");
      setCardFor(r.data);
    });
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? rows.filter((r) => r.customer.name.toLowerCase().includes(s) || (r.customer.cardCode ?? "").toLowerCase().includes(s) || phoneMatches(r.customer.phone ?? "", s)) : rows;
  }, [rows, q]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ivory-dim" />
          <input className="field ps-9" placeholder="Nom, téléphone ou code carte (TW-…)" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && /^tw-/i.test(q.trim()) && findCard()} aria-label="Rechercher un client" />
        </div>
        <button className="btn-outline btn-sm" onClick={findCard} disabled={finding || q.trim().length < 4} title="Code carte (TW-XXXXX) ou téléphone">
          <Gift className="h-4 w-4" /> Carte fidélité
        </button>
        <ScanCard />
        <button className="btn-gold btn-sm" onClick={() => setCreating(true)}>
          <UserPlus className="h-4 w-4" /> Nouveau client
        </button>
        {canArchive && (
          <Link href={showArchived ? "/dashboard/clients" : "/dashboard/clients?archived=1"} className="btn-ghost btn-sm">
            {showArchived ? "Masquer les archivés" : "Voir les archivés"}
          </Link>
        )}
      </div>
      {filtered.length === 0 ? (
        <EmptyState title="Aucun client" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-hair text-start text-[11px] uppercase tracking-[0.14em] text-ivory-muted">
                <th className="px-4 py-3 text-start font-medium">Client</th>
                <th className="px-4 py-3 text-start font-medium">Visites</th>
                {showSpending && <th className="px-4 py-3 text-start font-medium">Dépenses</th>}
                <th className="px-4 py-3 text-start font-medium">Dernière visite</th>
                <th className="px-4 py-3 text-start font-medium">Barbier préféré</th>
                <th className="px-4 py-3 text-start font-medium">Annul. / Absences</th>
                <th className="px-4 py-3 text-end font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hair">
              {filtered.map((r) => (
                <tr key={r.customer.id} className="cursor-pointer hover:bg-white/[0.02]" onClick={() => setOpen(r)}>
                  <td className="px-4 py-3">
                    <span className="block text-ivory">{r.customer.name}</span>
                    <span className="text-xs text-ivory-dim">{r.customer.phone ? formatPhone(r.customer.phone) : "—"}</span>
                    {r.customer.archived && <span className="ms-2 text-[10px] uppercase text-bad">archivé</span>}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{r.visits}</td>
                  {showSpending && <td className="px-4 py-3 tabular-nums">{formatDH(r.spending)}</td>}
                  <td className="px-4 py-3 text-ivory-muted">{r.lastVisit ? formatDateShort(r.lastVisit) : "—"}</td>
                  <td className="px-4 py-3 text-ivory-muted">{r.preferredBarber ?? "—"}</td>
                  <td className="px-4 py-3 tabular-nums">
                    <span className={r.cancellations ? "text-ivory" : "text-ivory-dim"}>{r.cancellations}</span>
                    {" / "}
                    <span className={r.noShows ? "text-bad" : "text-ivory-dim"}>{r.noShows}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <button className="flex h-8 w-8 items-center justify-center rounded border border-gold/60 text-gold-light transition hover:bg-gold hover:text-ink" onClick={() => setEditing(r.customer)} aria-label={`Modifier ${r.customer.name}`} title="Modifier">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {canDelete && (
                        <button className="flex h-8 w-8 items-center justify-center rounded border border-gold/60 text-gold-light transition hover:border-bad hover:bg-bad hover:text-ivory" onClick={() => setDeleting(r.customer)} aria-label={`Supprimer ${r.customer.name}`} title="Supprimer">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && <CustomerDialog row={open} onClose={() => setOpen(null)} canArchive={canArchive} canDelete={canDelete} showSpending={showSpending} />}
      {cardFor && (
        <Dialog open onClose={() => setCardFor(null)} title="Carte fidélité">
          <LoyaltyPanel customerId={cardFor} />
        </Dialog>
      )}
      {editing && <EditCustomerDialog customer={editing} onClose={() => setEditing(null)} />}
      {deleting && <DeleteCustomerDialog customer={deleting} onClose={() => setDeleting(null)} />}
      {creating && (
        <NewCustomerDialog
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setCreating(false);
            setCardFor(id);
          }}
        />
      )}
    </div>
  );
}

/** Edit a client's name, phone, email and notes. */
function EditCustomerDialog({ customer, onClose }: { customer: Customer; onClose: () => void }) {
  const toast = useToast();
  const router = useRouter();
  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone ? formatPhone(customer.phone) : "");
  const [email, setEmail] = useState(customer.email ?? "");
  const [notes, setNotes] = useState(customer.notes ?? "");
  const [pending, start] = useTransition();
  const save = () =>
    start(async () => {
      const r = await updateCustomerAction({ customerId: customer.id, name, phone: phone || undefined, email, notes });
      toast(r.ok ? "success" : "error", r.ok ? "Fiche client mise à jour" : r.message);
      if (r.ok) {
        router.refresh();
        onClose();
      }
    });
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Modifier — ${customer.name}`}
      footer={
        <button className="btn-gold btn-sm" disabled={pending || name.trim().length < 2} onClick={save}>
          <Pencil className="h-4 w-4" /> Enregistrer
        </button>
      }
    >
      <div className="grid gap-4">
        <Field label="Nom complet" htmlFor="ec-name">
          <input id="ec-name" className="field" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Téléphone" htmlFor="ec-phone">
          <input id="ec-phone" className="field" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="06 12 34 56 78" />
        </Field>
        <Field label="E-mail (facultatif)" htmlFor="ec-email">
          <input id="ec-email" className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Notes" htmlFor="ec-notes">
          <textarea id="ec-notes" className="field min-h-[80px]" maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Préférences, allergies…" />
        </Field>
      </div>
    </Dialog>
  );
}

/** Permanently delete a client (owner only): type SUPPRIMER to confirm. */
function DeleteCustomerDialog({ customer, onClose }: { customer: Customer; onClose: () => void }) {
  const toast = useToast();
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [pending, start] = useTransition();
  return (
    <ConfirmDialog
      open
      onClose={onClose}
      danger
      pending={pending || typed !== "SUPPRIMER"}
      title={`Supprimer ${customer.name} ?`}
      message="Action irréversible : la fiche et la carte fidélité sont supprimées. Les rendez-vous passés restent dans les statistiques, sans données personnelles. Tapez SUPPRIMER pour confirmer."
      confirmLabel="Supprimer"
      onConfirm={() =>
        start(async () => {
          const r = await deleteCustomerAction({ customerId: customer.id, confirm: typed });
          toast(r.ok ? "success" : "error", r.message ?? (r.ok ? "Client supprimé" : "Erreur"));
          if (r.ok) {
            router.refresh();
            onClose();
          }
        })
      }
    >
      <input className="field mt-4" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="SUPPRIMER" aria-label="Confirmation" autoFocus />
    </ConfirmDialog>
  );
}

/** Staff: register a client (name, phone, optional email); their loyalty card opens right after. */
function NewCustomerDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const toast = useToast();
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [pending, start] = useTransition();
  const save = () =>
    start(async () => {
      const r = await createCustomerAction({ name, phone, email });
      if (!r.ok) return toast("error", r.message);
      toast("success", "Client enregistré");
      router.refresh();
      onCreated(r.data);
    });
  return (
    <Dialog
      open
      onClose={onClose}
      title="Nouveau client"
      footer={
        <button className="btn-gold btn-sm" disabled={pending || name.trim().length < 2 || phone.trim().length < 6} onClick={save}>
          <UserPlus className="h-4 w-4" /> Enregistrer et ouvrir sa carte
        </button>
      }
    >
      <div className="grid gap-4">
        <Field label="Nom complet" htmlFor="nc-name">
          <input id="nc-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <Field label="Téléphone" htmlFor="nc-phone" hint="Si ce numéro existe déjà, sa fiche est réutilisée.">
          <input id="nc-phone" className="field" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="06 12 34 56 78" />
        </Field>
        <Field label="E-mail (facultatif)" htmlFor="nc-email">
          <input id="nc-email" className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}

function CustomerDialog({ row, onClose, canArchive, canDelete, showSpending }: { row: CustomerRow; onClose: () => void; canArchive: boolean; canDelete: boolean; showSpending: boolean }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [notes, setNotes] = useState(row.customer.notes ?? "");
  const [confirm, setConfirm] = useState<"anonymize" | "delete" | null>(null);
  const [typed, setTyped] = useState("");
  const c = row.customer;
  const done = (r: { ok: boolean; message?: string }) => {
    toast(r.ok ? "success" : "error", r.message ?? (r.ok ? "OK" : t.common.error));
    if (r.ok) {
      router.refresh();
      onClose();
    }
  };

  return (
    <Dialog open onClose={onClose} title={c.name} size="lg">
      <div className="grid gap-6 md:grid-cols-[1fr_1.3fr]">
        <div className="space-y-4">
          <LoyaltyPanel customerId={c.id} historyIn={`loyalty-history-${c.id}`} />
          <div>
            <label className="label" htmlFor="cu-notes">
              Notes internes
            </label>
            <textarea id="cu-notes" className="field min-h-[90px]" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Allergies, préférences…" />
            <button className="btn-gold btn-sm mt-2" disabled={pending || notes === (c.notes ?? "")} onClick={() => start(async () => done(await updateCustomerAction({ customerId: c.id, notes })))}>
              {t.common.save}
            </button>
          </div>
          {(canArchive || canDelete) && (
            <div className="flex flex-wrap gap-2 border-t border-hair pt-4">
              {canArchive && (
                <button className="btn-ghost btn-sm" disabled={pending} onClick={() => start(async () => done(await archiveCustomerAction({ customerId: c.id, archived: !c.archived })))}>
                  {c.archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />} {c.archived ? "Restaurer" : "Archiver"}
                </button>
              )}
              {canDelete && !c.anonymized && (
                <>
                  <button className="btn-ghost btn-sm" onClick={() => setConfirm("anonymize")}>
                    <EyeOff className="h-4 w-4" /> Anonymiser
                  </button>
                  <button className="btn-ghost btn-sm hover:text-bad" onClick={() => setConfirm("delete")}>
                    <Trash2 className="h-4 w-4" /> Supprimer
                  </button>
                </>
              )}
            </div>
          )}
        </div>
        <div>
          <p className="label">Historique</p>
          <ul className="max-h-[420px] divide-y divide-hair overflow-y-auto rounded border border-hair">
            {row.history.length === 0 && <li className="p-4 text-sm text-ivory-dim">Aucune visite.</li>}
            {row.history.map((h) => (
              <li key={h.id} className="px-4 py-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ivory">{formatDateShort(h.date)}</span>
                  <StatusBadge status={h.status} label={t.status[h.status]} />
                </div>
                <p className="text-xs text-ivory-muted">
                  {h.services} · {h.barber}
                  {showSpending ? ` · ${formatDH(h.amount)}` : ""}
                </p>
                {h.note && <p className="mt-1 text-xs italic text-ivory-dim">« {h.note} »</p>}
              </li>
            ))}
          </ul>
          {/* Stamp history (rendered here by the loyalty card on the left) */}
          <div id={`loyalty-history-${c.id}`} className="mt-5" />
          {/* Visit stats + contact, under the stamp history */}
          <div className="mt-5 space-y-4">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Visites", row.visits],
              ...(showSpending ? [["Dépenses", formatDH(row.spending)]] : []),
              ["Annulations", `${row.cancellations}${row.lateCancellations ? ` (${row.lateCancellations} tardives)` : ""}`],
              ["Absences", row.noShows],
              ["Barbier préféré", row.preferredBarber ?? "—"],
              ["Services préférés", row.preferredServices.join(", ") || "—"],
            ].map(([k, v]) => (
              <div key={String(k)} className="rounded border border-hair p-3">
                <dt className="text-[10px] uppercase tracking-[0.14em] text-ivory-dim">{k}</dt>
                <dd className="mt-1 text-ivory">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="text-sm text-ivory-muted">
            {c.phone && <p>{formatPhone(c.phone)}</p>}
            {c.email && <p>{c.email}</p>}
          </div>
          {c.phone && (
            <div className="flex gap-2">
              <a href={`tel:${c.phone}`} className="btn-outline btn-sm">
                <Phone className="h-4 w-4" /> Appeler
              </a>
              <a href={whatsappLink(c.phone)} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm">
                <WhatsAppIcon className="h-4 w-4" /> WhatsApp
              </a>
            </div>
          )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirm === "anonymize"}
        onClose={() => setConfirm(null)}
        danger
        pending={pending}
        title="Anonymiser ce client ?"
        message="Nom, téléphone, e-mail et notes seront effacés définitivement. L'historique des visites est conservé de façon anonyme pour les statistiques."
        confirmLabel="Anonymiser"
        onConfirm={() => start(async () => done(await anonymizeCustomerAction(c.id)))}
      />
      <ConfirmDialog
        open={confirm === "delete"}
        onClose={() => setConfirm(null)}
        danger
        pending={pending || typed !== "SUPPRIMER"}
        title="Supprimer ce client ?"
        message="Action irréversible. Les rendez-vous passés restent dans les statistiques, sans données personnelles. Tapez SUPPRIMER pour confirmer."
        confirmLabel="Supprimer"
        onConfirm={() => start(async () => done(await deleteCustomerAction({ customerId: c.id, confirm: typed })))}
      >
        <input className="field mt-4" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="SUPPRIMER" aria-label="Confirmation" />
      </ConfirmDialog>
    </Dialog>
  );
}
