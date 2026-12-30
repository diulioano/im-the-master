export type EmailMessage = { to: string; subject: string; html: string; text: string };
export type EmailSender = (message: EmailMessage) => Promise<void>;

const NAME = "I'm the Master";

/** O e-mail do próprio Cloudflare: usa o domínio que a conta já tem verificado, sem outra chave. */
export function cloudflareSender(binding: Pick<SendEmail, "send">, address: string): EmailSender {
  return async (m) => void (await binding.send({ from: { email: address, name: NAME }, ...m }));
}

/** https://resend.com/docs/api-reference/emails/send-email */
export function resendSender(apiKey: string, address: string, fetchFn: typeof fetch = fetch): EmailSender {
  const from = `${NAME} <${address}>`;
  return async (m) => {
    const res = await fetchFn("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [m.to], subject: m.subject, html: m.html, text: m.text }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text().catch(() => "")).slice(0, 300)}`);
  };
}

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Um bilhete de papel sobre a base de corte. Tabela e estilo inline: é e-mail. */
function note(opts: { preview: string; title: string; body: string; button: string; link: string; foot: string }): string {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(opts.title)}</title></head>
<body style="margin:0;background:#0d4a43;padding:36px 12px;font-family:'Trebuchet MS',Verdana,sans-serif;color:#1b2f8f">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(opts.preview)}${"&zwnj;&nbsp;".repeat(40)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:440px;background:#fbfcff;border-radius:4px">
<tr><td style="padding:30px 32px 0;border-top:14px solid #ffe14a"><h1 style="margin:0;font-size:28px;line-height:1.1;color:#1b2f8f">${esc(opts.title)}</h1></td></tr>
<tr><td style="padding:14px 32px 22px;font-size:16px;line-height:1.5;color:#26336b">${esc(opts.body)}</td></tr>
<tr><td style="padding:0 32px 26px"><a href="${esc(opts.link)}" style="display:inline-block;background:#1b2f8f;color:#ffffff;text-decoration:none;font-weight:bold;font-size:17px;padding:14px 24px;border-radius:4px">${esc(opts.button)}</a></td></tr>
<tr><td style="padding:16px 32px 26px;border-top:2px dashed #bcd3f0;font-size:13px;line-height:1.5;color:#4a5689">${esc(opts.foot)}</td></tr>
</table></td></tr></table></body></html>`;
}

export function loginEmail(link: string, minutes: number): Omit<EmailMessage, "to"> {
  const foot = `O link vale por ${minutes} minutos e funciona uma vez só. Se não foi você que pediu, ignore: ninguém entra sem ele.`;
  return {
    subject: "Seu bilhete de entrada: I'm the Master",
    html: note({ preview: `Vale por ${minutes} minutos.`, title: "I'm the Master", body: "Aqui está o seu bilhete de entrada. É só abrir.", button: "Entrar na mesa", link, foot }),
    text: `I'm the Master\n\nSeu bilhete de entrada:\n${link}\n\n${foot}`,
  };
}

export function inviteEmail(link: string, table: string, master: string): Omit<EmailMessage, "to"> {
  const body = `${master} guardou um lugar para você na mesa "${table}".`;
  const foot = "Entre com este mesmo e-mail. Não precisa de senha.";
  return {
    subject: `${master} chamou você para jogar: ${table}`,
    html: note({ preview: body, title: "Tem lugar para você", body, button: "Ver o convite", link, foot }),
    text: `${body}\n\n${link}\n\n${foot}`,
  };
}
