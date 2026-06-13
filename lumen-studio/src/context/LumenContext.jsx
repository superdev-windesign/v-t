"use client";

import { createContext, useContext, useReducer, useCallback, useRef } from "react";
import { getDefaults } from "../data/effects";
import { PRESETS } from "../data/presets";

/* ---------- Initial state ---------- */
let uidCounter = 0;

function buildPresetStack(presetIndex) {
  return PRESETS[presetIndex].stack.map((s) => ({
    uid: ++uidCounter,
    id: s.id,
    on: true,
    params: Object.assign(getDefaults(s.id), s.params),
  }));
}

const initialStack = buildPresetStack(2); // "Liquid Metal"

const initialState = {
  stack: initialStack,
  selectedUid: initialStack.length ? initialStack[0].uid : null,
  playing: true,
  compare: false,
  recording: false,
  toastMsg: null,
};

/* ---------- Reducer ---------- */
function reducer(state, action) {
  switch (action.type) {
    case "ADD_EFFECT": {
      const fx = {
        uid: ++uidCounter,
        id: action.id,
        on: true,
        params: Object.assign(getDefaults(action.id), action.params || {}),
      };
      return {
        ...state,
        stack: [...state.stack, fx],
        selectedUid: fx.uid,
      };
    }

    case "REMOVE_EFFECT": {
      const newStack = state.stack.filter((f) => f.uid !== action.uid);
      return {
        ...state,
        stack: newStack,
        selectedUid:
          state.selectedUid === action.uid
            ? newStack.length
              ? newStack[newStack.length - 1].uid
              : null
            : state.selectedUid,
      };
    }

    case "TOGGLE_EFFECT": {
      return {
        ...state,
        stack: state.stack.map((f) =>
          f.uid === action.uid ? { ...f, on: !f.on } : f
        ),
      };
    }

    case "MOVE_EFFECT": {
      const idx = state.stack.findIndex((f) => f.uid === action.uid);
      const j = idx + action.dir;
      if (j < 0 || j >= state.stack.length) return state;
      const newStack = [...state.stack];
      [newStack[idx], newStack[j]] = [newStack[j], newStack[idx]];
      return { ...state, stack: newStack };
    }

    case "SET_PARAM": {
      return {
        ...state,
        stack: state.stack.map((f) =>
          f.uid === action.uid
            ? { ...f, params: { ...f.params, [action.key]: action.value } }
            : f
        ),
      };
    }

    case "SET_ALL_PARAMS": {
      return {
        ...state,
        stack: state.stack.map((f) =>
          f.uid === action.uid ? { ...f, params: { ...action.params } } : f
        ),
      };
    }

    case "SET_SELECTED":
      return { ...state, selectedUid: action.uid };

    case "APPLY_PRESET": {
      const newStack = buildPresetStack(action.presetIndex);
      return {
        ...state,
        stack: newStack,
        selectedUid: newStack.length ? newStack[newStack.length - 1].uid : null,
      };
    }

    case "TOGGLE_PLAY":
      return { ...state, playing: !state.playing };

    case "SET_COMPARE":
      return { ...state, compare: action.value };

    case "SET_RECORDING":
      return { ...state, recording: action.value };

    case "SHOW_TOAST":
      return { ...state, toastMsg: action.msg };

    case "HIDE_TOAST":
      return { ...state, toastMsg: null };

    default:
      return state;
  }
}

/* ---------- Context ---------- */
const LumenContext = createContext(null);

export function LumenProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const engineRef = useRef(null);
  const toastTimerRef = useRef(null);

  const toast = useCallback(
    (msg) => {
      dispatch({ type: "SHOW_TOAST", msg });
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        dispatch({ type: "HIDE_TOAST" });
      }, 2200);
    },
    []
  );

  return (
    <LumenContext.Provider value={{ state, dispatch, engineRef, toast }}>
      {children}
    </LumenContext.Provider>
  );
}

export function useLumen() {
  const ctx = useContext(LumenContext);
  if (!ctx) throw new Error("useLumen must be used within LumenProvider");
  return ctx;
}
