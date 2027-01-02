/** Como jogar, em um minuto. O mesmo texto serve à página /comecar e ao folheto que abre dentro da mesa. */
import { Dices, Search, Smile, type LucideIcon, Tv } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { CharacterSummary } from "../../shared/character";
import { Btn, Cutout, Dialog, InkIcon } from "../ui/kit";

export type Side = "jogador" | "mestre";
type Step = { title: string; text: ReactNode; art: ReactNode };

const Key = ({ children }: { children: ReactNode }) => <kbd className="border-[1.4px] border-pen bg-paper-2 px-1.5 font-hand text-[0.92em] font-semibold whitespace-nowrap text-pen">{children}</kbd>;
const On = ({ children }: { children: ReactNode }) => <strong className="text-pen">{children}</strong>;
/** Sem isto a linha quebra no hífen. */
const Mail = () => <span className="whitespace-nowrap">e-mail</span>;
const doll = (of: CharacterSummary) => <Cutout of={of} h={84} maxW={78} />;
const look = (id: string) => <Cutout look={id} h={78} maxW={78} />;
const icon = (name: string) => <InkIcon name={name} size={58} />;
/** O mesmo desenho do botão, para a pessoa achar na tela. */
const button = (Icon: LucideIcon) => <Icon size={50} strokeWidth={2} className="text-pen" aria-hidden />;

const STEPS: Record<Side, Step[]> = {
  jogador: [
    {
      title: "Sente à mesa",
      art: look("aldeao"),
      text: (
        <>
          O mestre manda um link. Abra, deixe seu <Mail /> e clique no link que chegar nele. Não tem senha: para voltar outro dia, é só entrar com o mesmo <Mail />.
        </>
      ),
    },
    {
      title: "Faça ou traga sua ficha",
      art: doll({ name: "a", race: "elfo", cls: "mago", level: 1, color: "#2f6fde" }),
      text: (
        <>
          Em <On>Recortar personagem</On>, escolha raça e classe pela figura: PV, CA e ataques saem prontos. Já tem ficha? <On>Trazer</On> lê o PDF, o arquivo do Foundry ou o texto colado.
        </>
      ),
    },
    {
      title: "Ande pelo mapa",
      art: icon("bota"),
      text: "Clique na sua peça e o mapa marca até onde ela chega. Clique num lugar e ela vai, contornando as paredes e contando os metros. No celular, o primeiro toque mostra o caminho e o segundo confirma. Arrastar também vale. A régua, na tira da câmera, mede sem mover ninguém.",
    },
    {
      title: "Role pela ficha",
      art: icon("corte"),
      text: (
        <>
          Perícia, resistência e iniciativa são botões: um clique e o dado cai na mesa. Para atacar, clique na arma e depois no alvo. <On>Vantagem</On> e <On>desvantagem</On> ficam ao lado do d20, embaixo.
        </>
      ),
    },
    {
      title: "Cuide dos seus PV",
      art: icon("escudo"),
      text: (
        <>
          Levou um golpe? Escreva quanto e aperte <On>Dano</On>. <On>Cura</On> devolve. Errou o número? Toque em <On>Desfazer</On>, no papel que aparece. A 0 PV a mesa abre os testes contra a morte.
        </>
      ),
    },
    {
      title: "Marque o que gastou",
      art: icon("magia"),
      text: (
        <>
          Em <On>Recursos</On>, na ficha, cada bolinha é um uso: espaço de magia, fúria, ki. Clique para gastar, clique de novo para devolver. Quem conjura escolhe, lê e rola em <On>Magias</On>, e a mesa lembra da concentração quando vem dano. Teia, névoa e as outras que duram ficam no mapa: arraste pela etiqueta, clique nela para apagar. Poção, tocha e varinha ficam na <On>Mochila</On>, com botão para usar. Quando o mestre chama um descanso curto, você recebe o botão dos dados de vida. No longo, volta o resto e metade dos dados. Passou de nível? <On>Subir de nível</On>, na ficha, leva você pelas escolhas.
        </>
      ),
    },
    {
      title: "Jogue a sua vez",
      art: icon("raio"),
      text: (
        <>
          Os papéis pendurados no alto são a ordem do combate. Quando chega em você, sobe um bilhete com quanto falta andar, seus ataques, suas magias e <On>Passar a vez</On>. A seta volta a peça para onde a vez começou. Está em outra aba? O nome dela avisa.
        </>
      ),
    },
    {
      title: "Ache pelo nome",
      art: button(Search),
      text: (
        <>
          Na lupa, escreva <On>furtiv</On> e role a perícia, ou <On>caído</On> e leia o que a condição faz. As ações do combate também estão lá, explicadas em duas frases. Escreva <On>bola de fogo</On> e leia a magia inteira: itens e regras também.
        </>
      ),
    },
    {
      title: "Reaja sem interromper",
      art: button(Smile),
      text: (
        <>
          O botão da carinha cola uma figurinha no seu papel, para todos verem. <On>Quero falar</On> levanta a mão até o mestre passar a palavra.
        </>
      ),
    },
    {
      title: "Fale só com o mestre",
      art: icon("revelar"),
      text: (
        <>
          O que você escreve no <On>Diário</On> vai só para o mestre. O bilhete não aparece para mais ninguém.
        </>
      ),
    },
  ],
  mestre: [
    {
      title: "Abra a mesa",
      art: look("dragao"),
      text: (
        <>
          Em <On>Nova mesa</On>, deixe marcado “Mapas prontos”, com salas e monstros escondidos, ou comece por uma aventura inteira, com roteiro de sala em sala.
        </>
      ),
    },
    {
      title: "Chame o grupo",
      art: look("aldeao"),
      text: (
        <>
          Com a mesa vazia, <On>Convidar jogadores</On> aparece no alto do mapa e dá o link para mandar a todo mundo. Depois, ele fica no nome da mesa.
        </>
      ),
    },
    {
      title: "Ponha os personagens",
      art: doll({ name: "b", race: "anao", cls: "guerreiro", level: 1, color: "#e23b3b" }),
      text: (
        <>
          Quando alguém termina a ficha, sobe um papel com <On>Pôr no mapa</On>. Clique, e quem é dono da peça já pode andar. O mesmo botão está em <On>Fichas</On>, no caderno.
        </>
      ),
    },
    {
      title: "Revele sala por sala",
      art: icon("revelar"),
      text: (
        <>
          Os jogadores só veem o que você abre. Sem nenhuma peça selecionada, o caderno mostra a planta: clique numa sala e ela aparece para todos. Na lista, o nome da sala abre o roteiro: o que ler em voz alta e o que é só seu. O olho, no alto, mostra a mesa como eles veem.
        </>
      ),
    },
    {
      title: "Esconda os monstros",
      art: look("ogro"),
      text: (
        <>
          Em <On>Peças</On>, escolha o monstro e clique no mapa. Ele nasce escondido. Para um bando, diga quantos por clique. Quando você revela o lugar, o site pergunta se já é hora de mostrar.
        </>
      ),
    },
    {
      title: "Comece o combate",
      art: icon("impacto"),
      text: (
        <>
          <On>Combate</On>, as espadas no alto, rola a iniciativa de quem está à vista. Cada jogador passa a própria vez. A dos monstros vem para o bilhete de baixo, com os ataques prontos. Quando o dano cai, aparece um papel para tirar os PV com um toque.
        </>
      ),
    },
    {
      title: "Ache pelo nome",
      art: button(Search),
      text: (
        <>
          <Key>Ctrl K</Key> ou a lupa. Escreva <On>gob</On> e ponha goblins no mapa, <On>refeit</On> e revele o refeitório, <On>agarrar</On> e leia a regra. Magias, itens e a ficha inteira de cada monstro abrem dali. No celular, ela está no nome da mesa.
        </>
      ),
    },
    {
      title: "Peça um teste",
      art: button(Dices),
      text: (
        <>
          Os dados, no alto, abrem <On>Pedir teste</On>. Escolha a perícia e quem rola: cada jogador recebe um botão, e os números chegam juntos para você.
        </>
      ),
    },
    {
      title: "Apague a luz",
      art: icon("luz"),
      text: (
        <>
          Em <On>Luz</On>, um clique escurece a sala. Tocha e fogueira iluminam em volta, e quem tem visão no escuro enxerga mais longe que os outros.
        </>
      ),
    },
    {
      title: "Deixe a névoa no mapa",
      art: icon("area"),
      text: (
        <>
          <On>Área</On> marca o que fica no lugar: gás, óleo em chamas, chão que cedeu. Dê um nome e, se quiser, quantas rodadas dura. A etiqueta arrasta, e um clique nela diz quem está dentro. Magia que dura já chega ao mapa sozinha.
        </>
      ),
    },
    {
      title: "Dê o clima",
      art: look("pinheiro"),
      text: (
        <>
          No nome do mapa, <On>Clima e som</On> faz nevar, chover ou subir brasa, e põe vento, mar ou fogueira no fundo. Cada pessoa liga o som no próprio aparelho.
        </>
      ),
    },
    {
      title: "Mostre a carta",
      art: icon("livro"),
      text: (
        <>
          Em <On>Folhas</On>, no diário, escreva a carta do vilão ou o cartaz da taverna. <On>Mostrar na mesa</On> abre a folha na tela de todos, e ela fica guardada para quem quiser reler.
        </>
      ),
    },
    {
      title: "Ponha o mapa na TV",
      art: button(Tv),
      text: (
        <>
          Jogando todos na mesma sala? No nome da mesa, <On>Abrir a tela</On> abre uma janela só com o que o grupo vê. De lá ninguém joga: é você que cobre, mostra folhas e revela, daqui.
        </>
      ),
    },
    {
      title: "Deixe o grupo descansar",
      art: look("tenda"),
      text: (
        <>
          Sem nada selecionado, o caderno tem <On>Descanso</On>, curto e longo. Os poderes e espaços de magia voltam na ficha de cada um.
        </>
      ),
    },
    {
      title: "Errou? Volte",
      art: icon("mover"),
      text: (
        <>
          Pintura, peça posta, sala revelada, dano, cura e descanso se desfazem com <Key>Ctrl Z</Key> ou no botão <On>Desfazer</On>. Peça tirada, combate encerrado e relógio apagado também voltam. A seta ao lado de <On>Próximo</On> volta uma vez. O cadeado, ao lado do nome do mapa, segura as peças dos jogadores enquanto você narra.
        </>
      ),
    },
  ],
};

const KEYS: { keys: string; does: string; only?: "mestre" | "jogador" }[] = [
  { keys: "Ctrl K", does: "Achar peça, ataque, perícia ou regra" },
  { keys: "← ↑ ↓ →", does: "Andar um quadrado; duas juntas, na diagonal" },
  { keys: "N N", does: "Passar a sua vez", only: "jogador" },
  { keys: "N", does: "Passar a vez", only: "mestre" },
  { keys: "Shift N", does: "Voltar uma vez", only: "mestre" },
  { keys: "G", does: "Ir até a sua peça" },
  { keys: "M T A R L Z P", does: "Mover, terreno, altura, revelar, luz, área, peças", only: "mestre" },
  { keys: "B", does: "Trocar pincel, retângulo, contorno e balde", only: "mestre" },
  { keys: "I", does: "Copiar do mapa o terreno ou a altura", only: "mestre" },
  { keys: "V segurado", does: "Ver como os jogadores", only: "mestre" },
  { keys: "C", does: "Ver de cima ou em pé" },
  { keys: "Q E", does: "Girar o mapa" },
  { keys: "F + −", does: "Enquadrar, aproximar, afastar" },
  { keys: "X segurado", does: "Medir até o ponteiro" },
  { keys: "D", does: "Escrever uma rolagem" },
  { keys: "J", does: "Abrir o diário" },
  { keys: "O", does: "Mostrar um lugar para todos" },
  { keys: "Ctrl Z", does: "Desfazer" },
  { keys: "?", does: "Abrir este folheto" },
];

/** Escolha do lado e os passos dele. `wide`: os passos cabem em duas colunas. `page`: na página, os títulos vêm logo depois do principal. */
export function Guide({ start, wide, page }: { start: Side; wide?: boolean; page?: boolean }) {
  const H = page ? "h2" : "h3";
  const [side, setSide] = useState(start);
  const keys = KEYS.filter((k) => !k.only || k.only === side);
  return (
    <div>
      <div role="group" aria-label="Você vai" className="flex flex-wrap gap-2">
        <Btn aria-pressed={side === "jogador"} onClick={() => setSide("jogador")}>
          Vou jogar
        </Btn>
        <Btn aria-pressed={side === "mestre"} onClick={() => setSide("mestre")}>
          Vou mestrar
        </Btn>
      </div>
      <ol key={side} className={`mt-5 grid gap-x-10 ${wide ? "min-[860px]:grid-cols-2" : ""}`}>
        {STEPS[side].map((s, i) => (
          <li key={s.title} className={`flex items-start gap-4 border-b-[1.4px] border-grid py-3.5 ${wide ? "min-[860px]:last:odd:col-span-2" : ""}`}>
            <span className="grid w-[78px] shrink-0 place-items-center">{s.art}</span>
            <div className="min-w-0 flex-1">
              <H className="text-[1.5rem] leading-tight text-pen">
                {i + 1}. {s.title}
              </H>
              <p className="mt-0.5 leading-snug">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <section className="mt-6 [@media(hover:none)]:hidden" aria-label="Atalhos do teclado">
        <H className="text-[1.5rem] text-pen">Atalhos do teclado</H>
        <dl className={`mt-2 grid gap-x-10 gap-y-1.5 ${wide ? "sm:grid-cols-2" : ""}`}>
          {keys.map((k) => (
            <div key={k.keys} className="flex items-baseline gap-3">
              <dt className="w-28 shrink-0">
                <Key>{k.keys}</Key>
              </dt>
              <dd className="leading-snug">{k.does}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

export const GuideNote = ({ open, onClose, start }: { open: boolean; onClose: () => void; start: Side }) => (
  <Dialog open={open} onClose={onClose} title="Como usar a mesa" wide seed={61}>
    <Guide start={start} wide />
  </Dialog>
);
