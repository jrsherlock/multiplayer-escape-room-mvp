import { BrowserRouter, Routes, Route } from "react-router-dom";
import { GameProvider } from "./contexts/GameContext";
import { Lobby } from "./components/Lobby";
import { GameShell } from "./components/GameShell";
import { DebriefScreen } from "./components/DebriefScreen";

export default function App() {
  return (
    <BrowserRouter>
      <GameProvider>
        <Routes>
          <Route path="/" element={<Lobby />} />
          <Route path="/game" element={<GameShell />} />
          <Route path="/debrief" element={<DebriefScreen />} />
        </Routes>
      </GameProvider>
    </BrowserRouter>
  );
}
