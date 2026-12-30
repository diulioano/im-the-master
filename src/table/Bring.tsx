/** Trazer uma ficha de outro lugar. Lê, e quem confere é o montador: nada é salvo daqui. */
import { useState, type DragEvent } from "react";
import { FileUp } from "lucide-react";
import type { Character } from "../../shared/character";
import { fromFields, fromJson, fromText, type Imported, type ImportResult } from "../../shared/import";
import { readPdf } from "../net/pdf";
import { Btn } from "../ui/kit";

const MAX_MB = 15;

async function readFile(file: File, color: Character["color"]): Promise<ImportResult> {
  if (file.size > MAX_MB * 1024 * 1024) return { ok: false, error: `O arquivo passa de ${MAX_MB} MB. Uma ficha costuma ter menos de 5.` };
  // O começo do arquivo diz o que ele é; o nome pode mentir.
  const head = await file.slice(0, 1024).text();
  if (!head.includes("%PDF-")) {
    if (head.includes("\0") || /^image\//.test(file.type)) return { ok: false, error: "Não sei ler este tipo de arquivo. Traga um PDF, um JSON ou cole o texto." };
    const raw = await file.text();
    return /^\s*[[{]/.test(raw) ? fromJson(raw, color) : fromText(raw, color, "arquivo de texto");
  }
  const { fields, text } = await readPdf(file);
  if (fields.some((f) => typeof f.value === "string" && f.value.trim())) return fromFields(fields, color);
  // Impressa em PDF: sobrou só o que está escrito na página, fora de ordem.
  const r = text.trim() ? fromText(text, color, "PDF sem campos") : null;
  if (r?.ok) return { ...r, check: ["Este PDF não tem campos: li o texto solto da página. Confira número por número.", ...r.check] };
  return fields.length ? fromFields(fields, color) : { ok: false, error: text.trim() ? "Este PDF não tem campos preenchidos, e do texto dele não saiu uma ficha. Copie os dados e cole abaixo." : "Este PDF é uma imagem, sem texto para ler. Digite os dados abaixo ou monte do zero." };
}

export function Bring({ color, onRead, onBack }: { color: Character["color"]; onRead: (r: Imported) => void; onBack: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const take = (r: ImportResult) => (r.ok ? onRead(r) : setError(r.error));
  const open = async (file: File | undefined) => {
    if (!file || busy) return;
    setBusy(true);
    setError(null);
    try {
      take(await readFile(file, color));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não consegui ler o arquivo.");
    }
    setBusy(false);
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    void open(e.dataTransfer.files[0]);
  };

  // O papel inteiro aceita o arquivo: solto fora da área, o navegador o abriria no lugar da mesa.
  return (
    <div className="flex flex-col gap-5" onDragOver={(e) => (e.preventDefault(), setOver(true))} onDragLeave={() => setOver(false)} onDrop={drop}>
      <p className="max-w-[62ch]">O site lê a ficha e abre o montador já preenchido, para você conferir antes de salvar.</p>
      <label
        className={`flex cursor-pointer flex-col items-center gap-1.5 border-[2px] border-dashed px-4 py-8 text-center focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-pen hover:border-pen ${over ? "border-pen bg-marker" : "border-pen-soft bg-paper-2"}`}
      >
        <input type="file" className="sr-only" accept=".pdf,.json,.txt,application/pdf,application/json,text/plain" disabled={busy} onChange={(e) => (void open(e.target.files?.[0]), (e.target.value = ""))} />
        <FileUp size={34} strokeWidth={2.2} className="text-pen" aria-hidden />
        <span className="font-title text-2xl text-pen" role="status">
          {busy ? "Lendo a ficha…" : "Escolha ou solte o arquivo aqui"}
        </span>
        <span className="max-w-[52ch] text-sm text-graphite">PDF preenchido (ficha oficial, D&D Beyond ou em português), JSON do Foundry VTT ou uma ficha baixada deste site.</span>
      </label>
      {error && (
        <p role="alert" className="max-w-[62ch] font-semibold text-red">
          {error}
        </p>
      )}
      <form onSubmit={(e) => (e.preventDefault(), setError(null), take(fromText(text, color)))} className="flex flex-col items-start gap-3">
        <label className="block w-full">
          <span className="label">Ou cole o texto da ficha</span>
          <textarea
            className="mt-1 block min-h-44 w-full resize-y border-[1.6px] border-pen bg-paper px-3 py-2 leading-7"
            placeholder={"Thorin, anão guerreiro de nível 4\nFOR 17 DES 12 CON 16 INT 10 SAB 13 CAR 8\nPV 40/44  CA 18\nPerícias: Atletismo, Percepção\nArmas: Machado grande, Machadinha"}
            value={text}
            maxLength={60_000}
            onChange={(e) => (setText(e.target.value), setError(null))}
          />
        </label>
        <div className="flex flex-wrap items-center gap-4">
          <Btn type="submit" look="main" disabled={busy || !text.trim()}>
            Ler o texto
          </Btn>
          <button type="button" className="link" onClick={onBack}>
            Montar do zero
          </button>
        </div>
      </form>
      <p className="text-sm text-graphite">A leitura acontece no seu navegador. O arquivo não é enviado para lugar nenhum.</p>
    </div>
  );
}
