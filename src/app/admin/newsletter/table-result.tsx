import { RevokeNewsletter } from "./controls";

export type NewsletterRow = {
  id: string; restaurant_id: string; email: string; language: "it" | "en";
  consent_at: string; consent_version: string; privacy_url: string;
  status: "active" | "revoked"; revoked_at: string | null;
};

const date = new Intl.DateTimeFormat("it-IT", { dateStyle: "short", timeStyle: "short", timeZone: "UTC" });

export function TableResult({ rows, names }: { rows: NewsletterRow[]; names: Map<string, string> }) {
  if (!rows.length) return <p className="note">Nessuna iscrizione corrisponde ai filtri.</p>;
  return <div className="overflow-x-auto">
    <table className="w-full border-collapse text-left text-sm">
      <thead><tr>{["Email", "Ristorante", "Lingua", "Consenso (UTC)", "Stato"].map(label =>
        <th key={label} scope="col" className="p-2">{label}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row.id} className="border-t border-line">
        <td className="p-2 break-all">{row.email}</td>
        <td className="p-2">{names.get(row.restaurant_id)}</td>
        <td className="p-2 uppercase">{row.language}</td>
        <td className="p-2">
          <time dateTime={row.consent_at}>{date.format(new Date(row.consent_at))}</time>
          <div className="note"><a className="underline" href={row.privacy_url} target="_blank" rel="noopener noreferrer">Informativa</a> · {row.consent_version}</div>
        </td>
        <td className="p-2">
          {row.status === "active" ? <><div>Attivo</div><RevokeNewsletter id={row.id} /></>
            : <>Revocato {row.revoked_at && <time dateTime={row.revoked_at}>{date.format(new Date(row.revoked_at))}</time>}</>}
        </td>
      </tr>)}</tbody>
    </table>
  </div>;
}
