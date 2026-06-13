"use client";

import { useMemo, useCallback } from "react";
import { EFFECTS } from "../data/effects";
import { PRESETS } from "../data/presets";
import { useLumen } from "../context/LumenContext";

export default function LeftPanel({ active }) {
  const { dispatch, toast } = useLumen();

  // Group effects by category
  const categories = useMemo(() => {
    const cats = {};
    for (const [id, fx] of Object.entries(EFFECTS)) {
      (cats[fx.cat] ||= []).push(id);
    }
    return cats;
  }, []);

  const handleAddEffect = useCallback(
    (id) => {
      dispatch({ type: "ADD_EFFECT", id });
      toast(`Added ${EFFECTS[id].name}`);
    },
    [dispatch, toast]
  );

  const handleApplyPreset = useCallback(
    (index, name) => {
      dispatch({ type: "APPLY_PRESET", presetIndex: index });
      toast(`Applied preset: ${name}`);
    },
    [dispatch, toast]
  );

  return (
    <div className={`panel${active ? " active" : ""}`} id="left">
      {/* Presets */}
      <div className="section-label">Presets</div>
      <div id="preset-list">
        {PRESETS.map((p, i) => (
          <div
            key={p.name}
            className="preset-item"
            onClick={() => handleApplyPreset(i, p.name)}
          >
            <div className="p-name">{p.name}</div>
            <div className="p-chips">{p.chips}</div>
          </div>
        ))}
      </div>

      {/* Effects browser */}
      <div className="section-label">Effects</div>
      <div id="fx-browser">
        {Object.entries(categories).map(([cat, ids]) => (
          <div key={cat} className="cat">
            <div className="cat-name">{cat}</div>
            {ids.map((id) => (
              <div
                key={id}
                className="fx-item"
                onClick={() => handleAddEffect(id)}
              >
                <span>{EFFECTS[id].name}</span>
                <span className="add">+</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div style={{ height: 16 }}></div>
    </div>
  );
}
