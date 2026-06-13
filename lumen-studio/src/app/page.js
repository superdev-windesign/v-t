"use client";

import { useState, useCallback } from "react";
import { LumenProvider } from "../context/LumenContext";
import TopBar from "../components/TopBar";
import LeftPanel from "../components/LeftPanel";
import Stage from "../components/Stage";
import RightPanel from "../components/RightPanel";
import Toast from "../components/Toast";

export default function Home() {
  const [leftActive, setLeftActive] = useState(false);
  const [rightActive, setRightActive] = useState(false);

  const toggleLeft = useCallback(() => {
    setRightActive(false);
    setLeftActive((v) => !v);
  }, []);

  const toggleRight = useCallback(() => {
    setLeftActive(false);
    setRightActive((v) => !v);
  }, []);

  return (
    <LumenProvider>
      <div id="app">
        <TopBar onToggleLeft={toggleLeft} onToggleRight={toggleRight} />
        <div id="main">
          <LeftPanel active={leftActive} />
          <Stage />
          <RightPanel active={rightActive} />
        </div>
      </div>
      <Toast />
    </LumenProvider>
  );
}
