"use client";

import { useCallback } from "react";
import { EFFECTS, getDefaults } from "../data/effects";
import { useLumen } from "../context/LumenContext";

export default function RightPanel({ active }) {
  const { state, dispatch } = useLumen();
  const { stack, selectedUid } = state;

  const selectedFx = stack.find((f) => f.uid === selectedUid);

  const handleSelect = useCallback(
    (uid) => dispatch({ type: "SET_SELECTED", uid }),
    [dispatch]
  );

  const handleToggle = useCallback(
    (uid) => dispatch({ type: "TOGGLE_EFFECT", uid }),
    [dispatch]
  );

  const handleMoveUp = useCallback(
    (uid) => dispatch({ type: "MOVE_EFFECT", uid, dir: +1 }),
    [dispatch]
  );

  const handleMoveDown = useCallback(
    (uid) => dispatch({ type: "MOVE_EFFECT", uid, dir: -1 }),
    [dispatch]
  );

  const handleRemove = useCallback(
    (uid) => dispatch({ type: "REMOVE_EFFECT", uid }),
    [dispatch]
  );

  const handleParamChange = useCallback(
    (uid, key, value) =>
      dispatch({ type: "SET_PARAM", uid, key, value: parseFloat(value) }),
    [dispatch]
  );

  const handleRandomize = useCallback(() => {
    if (!selectedFx) return;
    const newParams = {};
    for (const [k, s] of Object.entries(EFFECTS[selectedFx.id].params)) {
      const r = s.min + Math.random() * (s.max - s.min);
      newParams[k] =
        s.step >= 1 ? Math.round(r) : Math.round(r / s.step) * s.step;
    }
    dispatch({ type: "SET_ALL_PARAMS", uid: selectedFx.uid, params: newParams });
  }, [selectedFx, dispatch]);

  const handleReset = useCallback(() => {
    if (!selectedFx) return;
    dispatch({
      type: "SET_ALL_PARAMS",
      uid: selectedFx.uid,
      params: getDefaults(selectedFx.id),
    });
  }, [selectedFx, dispatch]);

  const formatValue = (val, schema) => {
    const isToggle = schema.min === 0 && schema.max === 1 && schema.step === 1;
    if (isToggle) return val > 0.5 ? "on" : "off";
    return (+val).toFixed(schema.step < 1 ? (schema.step < 0.01 ? 4 : 2) : 0);
  };

  return (
    <div className={`panel${active ? " active" : ""}`} id="right">
      {/* Stack header */}
      <div
        className="section-label"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingRight: 10,
        }}
      >
        <span>Effect stack</span>
        <span id="stack-count" className="mono" style={{ letterSpacing: 0 }}>
          {stack.length
            ? `${stack.length} ${stack.length === 1 ? "effect" : "effects"}`
            : ""}
        </span>
      </div>

      {/* Stack list */}
      <div id="stack-list">
        {stack.length === 0 ? (
          <div className="empty-stack">
            No effects yet.
            <br />
            Pick a preset or add effects from the left — they render
            top-to-bottom in this list.
          </div>
        ) : (
          [...stack].reverse().map((fx) => (
            <div
              key={fx.uid}
              className={
                "stack-row" +
                (fx.uid === selectedUid ? " selected" : "") +
                (fx.on ? "" : " off")
              }
              onClick={() => handleSelect(fx.uid)}
            >
              <button
                className="eye"
                title="Toggle visibility"
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggle(fx.uid);
                }}
              >
                {fx.on ? "👁" : "–"}
              </button>
              <span className="name">{EFFECTS[fx.id].name}</span>
              <button
                className="mv"
                title="Move up"
                onClick={(e) => {
                  e.stopPropagation();
                  handleMoveUp(fx.uid);
                }}
              >
                ↑
              </button>
              <button
                className="mv"
                title="Move down"
                onClick={(e) => {
                  e.stopPropagation();
                  handleMoveDown(fx.uid);
                }}
              >
                ↓
              </button>
              <button
                className="rm"
                title="Remove"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemove(fx.uid);
                }}
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>

      {/* Parameters panel */}
      <div id="params">
        <div className="section-label" id="params-title">
          {selectedFx ? EFFECTS[selectedFx.id].name : "Parameters"}
        </div>
        <div id="params-body">
          {!selectedFx ? (
            <div className="empty-stack">
              Select an effect in the stack to edit its parameters.
            </div>
          ) : (
            <>
              {Object.entries(EFFECTS[selectedFx.id].params).map(
                ([key, schema]) => (
                  <div key={key} className="param-row">
                    <div className="param-head">
                      <label>{schema.label}</label>
                      <span className="val mono">
                        {formatValue(selectedFx.params[key], schema)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={schema.min}
                      max={schema.max}
                      step={schema.step}
                      value={selectedFx.params[key]}
                      aria-label={schema.label}
                      onChange={(e) =>
                        handleParamChange(selectedFx.uid, key, e.target.value)
                      }
                    />
                  </div>
                )
              )}
              <div className="param-actions">
                <button className="btn" onClick={handleRandomize}>
                  🎲 Randomize
                </button>
                <button className="btn ghost" onClick={handleReset}>
                  Reset
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
