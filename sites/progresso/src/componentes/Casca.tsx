import {
  BookOpen, CalendarRange, ChartNoAxesColumn, CircleCheck, Ear, Heart, House, type LucideIcon, Menu, Settings, Sprout, Sunrise, WifiOff, X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useHoje, useTabela } from "../lib/dados.ts";
import { marcarIcone } from "../lib/push.ts";

const MENU: { rota: string; nome: string; Icone: LucideIcon }[] = [
  { rota: "/", nome: "Dashboard", Icone: House },
  { rota: "/desenvolvimento", nome: "Meu desenvolvimento", Icone: Sprout },
  { rota: "/atencao", nome: "Atenção e presença", Icone: Ear },
  { rota: "/relacionamento", nome: "Relacionamento", Icone: Heart },
  { rota: "/espiritual", nome: "Vida espiritual", Icone: Sunrise },
  { rota: "/desafio", nome: "Desafio de 7 dias", Icone: CalendarRange },
  { rota: "/diario", nome: "Diário", Icone: BookOpen },
  { rota: "/historico", nome: "Histórico", Icone: ChartNoAxesColumn },
  { rota: "/configuracoes", nome: "Configurações", Icone: Settings },
];

function useConexao() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const v = () => setOn(navigator.onLine);
    window.addEventListener("online", v);
    window.addEventListener("offline", v);
    return () => {
      window.removeEventListener("online", v);
      window.removeEventListener("offline", v);
    };
  }, []);
  return on;
}

export function Casca() {
  const menu = useRef<HTMLDialogElement>(null);
  const local = useLocation();
  const online = useConexao();
  const { hoje } = useHoje();
  const checkins = useTabela("checkins");
  const pendente = checkins.pronto && !checkins.linhas.some((c) => c.data === hoje && c.concluido_em);

  useEffect(() => {
    if (checkins.pronto) marcarIcone(pendente);
  }, [pendente, checkins.pronto]);
  useEffect(() => {
    menu.current?.close();
    window.scrollTo(0, 0);
  }, [local.pathname]);

  const links = MENU.map(({ rota, nome, Icone }) => (
    <NavLink key={rota} to={rota} end={rota === "/"}>
      <Icone size={18} strokeWidth={1.75} aria-hidden />
      {nome}
    </NavLink>
  ));

  return (
    <div className="casca">
      <a className="pular" href="#conteudo">Ir para o conteúdo</a>
      <aside className="lateral">
        <p className="marca">PROGRESSO</p>
        <nav aria-label="Menu principal">{links}</nav>
      </aside>

      <main id="conteudo" tabIndex={-1}>
        {!online && (
          <p className="faixa" role="status">
            <WifiOff size={16} aria-hidden /> Sem conexão. O que você escrever fica guardado neste aparelho e é enviado depois.
          </p>
        )}
        <Outlet />
      </main>

      <nav className="abas" aria-label="Atalhos">
        <NavLink to="/" end><House size={21} strokeWidth={1.75} aria-hidden />Hoje</NavLink>
        <NavLink to="/desenvolvimento"><Sprout size={21} strokeWidth={1.75} aria-hidden />Pilares</NavLink>
        <NavLink to="/checkin">
          <span className="com-ponto">
            <CircleCheck size={21} strokeWidth={1.75} aria-hidden />
            {pendente && <i className="ponto" />}
          </span>
          Check-in{pendente && <span className="so-leitor"> pendente</span>}
        </NavLink>
        <NavLink to="/diario"><BookOpen size={21} strokeWidth={1.75} aria-hidden />Diário</NavLink>
        <button type="button" onClick={() => menu.current?.showModal()}><Menu size={21} strokeWidth={1.75} aria-hidden />Menu</button>
      </nav>

      <dialog ref={menu} className="gaveta" aria-label="Menu principal" onClick={(e) => e.target === menu.current && menu.current.close()}>
        <div>
          <header>
            <p className="marca">PROGRESSO</p>
            <button type="button" className="icone" aria-label="Fechar menu" onClick={() => menu.current?.close()}><X size={20} aria-hidden /></button>
          </header>
          <nav onClick={() => menu.current?.close()}>{links}</nav>
        </div>
      </dialog>
    </div>
  );
}
