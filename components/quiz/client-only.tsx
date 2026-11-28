"use client";

import dynamic from "next/dynamic";

/** The live quiz screens read browser storage, so they render on the client only. */
export const HostScreen = dynamic(() => import("./host-screen").then((m) => m.HostScreen), { ssr: false });
export const Player = dynamic(() => import("./player").then((m) => m.Player), { ssr: false });
