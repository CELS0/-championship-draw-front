import { useEffect, useState } from "react";
import { initPlayers } from "./services/api";
import { useDraw } from "./lib/useDraw";
import { Opening } from "./screens/Opening";
import { DrawScreen } from "./screens/DrawScreen";
import { CardsScreen } from "./screens/CardsScreen";
import { TeamsScreen } from "./screens/TeamsScreen";
import { AdminScreen } from "./screens/AdminScreen";
import { PlayersShow, TeamsShow } from "./screens/Presentation";
import { MobileApp } from "./mobile/MobileApp";
import { startCloud, useCloud } from "./lib/cloud";
import { useIsMobile } from "./lib/useIsMobile";
import { CloudNotice } from "./ui/CloudPanel";

initPlayers();
startCloud();

function useHashRoute() {
  const read = () => window.location.hash.replace(/^#\/?/, "");
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export function App() {
  const route = useHashRoute();
  const [rosterVersion, setRosterVersion] = useState(0);
  const draw = useDraw(rosterVersion, useCloud().epoch);
  const mobile = useIsMobile();

  if (mobile) {
    return <MobileApp key={route} route={route} draw={draw} onRosterChange={() => setRosterVersion((v) => v + 1)} />;
  }

  let screen;
  switch (route) {
    case "sorteio":
      screen = <DrawScreen draw={draw} />;
      break;
    case "cartas":
      screen = <CardsScreen players={draw.players} pots={draw.pots} teamOf={draw.teamOf} />;
      break;
    case "times":
      screen = <TeamsScreen draw={draw} />;
      break;
    case "apresentacao":
      screen = <PlayersShow draw={draw} />;
      break;
    case "apresentacao-times":
      screen = <TeamsShow draw={draw} />;
      break;
    case "admin":
      screen = <AdminScreen onRosterChange={() => setRosterVersion((v) => v + 1)} />;
      break;
    default:
      screen = <Opening />;
  }

  return <><main key={route}>{screen}</main>{route !== "admin" && <CloudNotice />}</>;
}
