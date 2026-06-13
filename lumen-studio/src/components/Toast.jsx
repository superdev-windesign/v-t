"use client";

import { useEffect, useRef } from "react";
import { useLumen } from "../context/LumenContext";

export default function Toast() {
  const { state } = useLumen();
  const elRef = useRef(null);

  useEffect(() => {
    if (!elRef.current) return;
    if (state.toastMsg) {
      elRef.current.classList.add("show");
    } else {
      elRef.current.classList.remove("show");
    }
  }, [state.toastMsg]);

  return (
    <div id="toast" ref={elRef}>
      {state.toastMsg}
    </div>
  );
}
