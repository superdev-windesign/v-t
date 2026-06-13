"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import { useLumen } from "../context/LumenContext";
import LumenEngine from "../engine/LumenEngine";

export default function Stage() {
  const { state, dispatch, engineRef, toast } = useLumen();
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const [timecode, setTimecode] = useState("00:00.00");

  // Initialize engine on mount
  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new LumenEngine(canvasRef.current);
    engineRef.current = engine;

    engine.start((t) => {
      const mm = String(Math.floor(t / 60)).padStart(2, "0");
      const ss = String(Math.floor(t % 60)).padStart(2, "0");
      const ms = String(Math.floor((t % 1) * 100)).padStart(2, "0");
      setTimecode(`${mm}:${ss}.${ms}`);
    });

    return () => {
      engine.stop();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync stack to engine
  useEffect(() => {
    engineRef.current?.setStack(state.stack);
  }, [state.stack, engineRef]);

  // Sync compare mode
  useEffect(() => {
    engineRef.current?.setCompare(state.compare);
  }, [state.compare, engineRef]);

  // Sync playing state
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setPlaying(state.playing);
      engineRef.current.toggleVideoPlayback(state.playing);
    }
  }, [state.playing, engineRef]);

  // Drag and drop handlers
  const handleDragEnter = useCallback((e) => {
    e.preventDefault();
    stageRef.current?.classList.add("dragging");
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    stageRef.current?.classList.add("dragging");
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    if (e.target === stageRef.current) {
      stageRef.current?.classList.remove("dragging");
    }
  }, []);

  const handleDrop = useCallback(
    async (e) => {
      e.preventDefault();
      stageRef.current?.classList.remove("dragging");
      const f = e.dataTransfer.files?.[0];
      if (!f) return;
      try {
        const msg = await engineRef.current?.loadFile(f);
        toast(msg);
      } catch (err) {
        toast(err);
      }
    },
    [engineRef, toast]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "\\") {
        dispatch({ type: "SET_COMPARE", value: true });
      }
      if (e.key === " " && e.target === document.body) {
        e.preventDefault();
        dispatch({ type: "TOGGLE_PLAY" });
      }
    };
    const handleKeyUp = (e) => {
      if (e.key === "\\") {
        dispatch({ type: "SET_COMPARE", value: false });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [dispatch]);

  // Compare pointer-up listener (window-level)
  useEffect(() => {
    const handlePointerUp = () => {
      if (state.compare) {
        dispatch({ type: "SET_COMPARE", value: false });
      }
    };
    window.addEventListener("pointerup", handlePointerUp);
    return () => window.removeEventListener("pointerup", handlePointerUp);
  }, [state.compare, dispatch]);

  const handleTogglePlay = useCallback(() => {
    dispatch({ type: "TOGGLE_PLAY" });
  }, [dispatch]);

  return (
    <div
      id="stage"
      ref={stageRef}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div id="canvas-wrap">
        <canvas id="gl" ref={canvasRef}></canvas>
        <div id="dropzone">Drop an image or video</div>
      </div>
      <div id="transport">
        <button className="btn" id="btn-play" onClick={handleTogglePlay}>
          {state.playing ? "⏸" : "▶"}
        </button>
        <span id="timecode" className="mono">
          {timecode}
        </span>
        <span id="hint">
          Drop any image or video onto the canvas · stack effects from the left ·
          tune on the right
        </span>
      </div>
    </div>
  );
}
