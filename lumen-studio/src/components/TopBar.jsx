"use client";

import { useRef, useCallback } from "react";
import { useLumen } from "../context/LumenContext";

export default function TopBar({ onToggleLeft, onToggleRight }) {
  const { state, dispatch, engineRef, toast } = useLumen();
  const fileInputRef = useRef(null);

  const handleUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const msg = await engineRef.current?.loadFile(file);
        toast(msg);
      } catch (err) {
        toast(err);
      }
      e.target.value = "";
    },
    [engineRef, toast]
  );

  const handleCompareDown = useCallback(() => {
    dispatch({ type: "SET_COMPARE", value: true });
  }, [dispatch]);

  const handleCompareUp = useCallback(() => {
    dispatch({ type: "SET_COMPARE", value: false });
  }, [dispatch]);

  const handleRecord = useCallback(async () => {
    if (state.recording) return;
    dispatch({ type: "SET_RECORDING", value: true });
    try {
      const msg = await engineRef.current?.recordWebM(5);
      toast(msg);
    } catch (err) {
      toast(err);
    }
    dispatch({ type: "SET_RECORDING", value: false });
  }, [state.recording, dispatch, engineRef, toast]);

  const handleExport = useCallback(async () => {
    try {
      const msg = await engineRef.current?.exportPNG();
      toast(msg);
    } catch (err) {
      toast(err);
    }
  }, [engineRef, toast]);

  return (
    <div id="topbar">
      <div className="logo">
        <div className="logo-dot"></div>
        Lumen
      </div>
      <span id="projname" className="mono">
        untitled-01
      </span>
      <div className="spacer"></div>
      <div id="tabs">
        <button className="btn ghost" id="tab-fx" onClick={onToggleLeft}>
          Effects
        </button>
        <button className="btn ghost" id="tab-stack" onClick={onToggleRight}>
          Stack
        </button>
      </div>
      <button className="btn ghost" id="btn-upload" onClick={handleUpload}>
        ⬆ <span className="btxt">Upload</span>
      </button>
      <button
        className="btn"
        id="btn-compare"
        title="Hold to see original"
        onPointerDown={handleCompareDown}
        onPointerUp={handleCompareUp}
      >
        ◐ <span className="btxt">Original</span>
      </button>
      <button className="btn" id="btn-record" onClick={handleRecord}>
        {state.recording ? (
          <>
            <span className="rec-dot"></span>{" "}
            <span className="btxt">Recording…</span>
          </>
        ) : (
          <>
            ● <span className="btxt">Record 5s</span>
          </>
        )}
      </button>
      <button className="btn primary" id="btn-export" onClick={handleExport}>
        Export PNG
      </button>
      <input
        type="file"
        id="file-input"
        accept="image/*,video/*"
        hidden
        ref={fileInputRef}
        onChange={handleFileChange}
      />
    </div>
  );
}
