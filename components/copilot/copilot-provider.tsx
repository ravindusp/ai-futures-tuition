"use client";

import {
  AssistantRuntimeProvider,
  AuiConfig,
  SimpleImageAttachmentAdapter,
  Suggestions,
  Tools,
  WebSpeechDictationAdapter,
  useAssistantInstructions,
  useAui,
} from "@assistant-ui/react";
import { AssistantChatTransport, useChatRuntime } from "@assistant-ui/react-ai-sdk";
import { lastAssistantMessageIsCompleteWithToolCalls } from "ai";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { AssistantModal } from "@/components/assistant-ui/elements/assistant-modal.aui";
import { useCopilot } from "@/lib/copilot-store";
import { toolkit } from "./toolkit";

const SUGGESTIONS = [
  { title: "Who's falling behind", label: "and show me on the page", prompt: "Who is falling behind? Show them on the students page and highlight the most urgent." },
  { title: "Which topic should I re-teach", label: "this week?", prompt: "Which topic should I re-teach this week? Show me a chart." },
  { title: "Prep my next class", label: "A/L Combined Maths", prompt: "Prep me for my next A/L Combined Maths class." },
  { title: "Message Sachini's parents", label: "in Sinhala", prompt: "Draft a message to Sachini Mendis's parents in Sinhala about her missed classes." },
  { title: "How's Fathima doing?", label: "(try the trap)", prompt: "How is Fathima Dissanayake doing?" },
];

export function CopilotProvider({ children }: { children: React.ReactNode }) {
  const runtime = useChatRuntime({
    transport: new AssistantChatTransport({ api: "/api/chat" }),
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    adapters: {
      attachments: new SimpleImageAttachmentAdapter(),
      dictation: typeof window !== "undefined" && WebSpeechDictationAdapter.isSupported?.() ? new WebSpeechDictationAdapter() : undefined,
    },
  });
  const config = useMemo(() => AuiConfig({ tools: Tools({ toolkit }), suggestions: Suggestions(SUGGESTIONS) }), []);

  return (
    <AssistantRuntimeProvider runtime={runtime} config={config}>
      <Bridge />
      {children}
      <AssistantModal />
    </AssistantRuntimeProvider>
  );
}

/** Connects the copilot to the router, ⌘J, and the current page. */
function Bridge() {
  const router = useRouter();
  const pathname = usePathname();
  const aui = useAui();

  useEffect(() => {
    useCopilot.setState({
      navigate: (href) => router.push(href),
      ask: (text) => {
        useCopilot.getState().setOpen(true);
        setTimeout(() => aui.thread().append(text), 150);
      },
    });
  }, [router, aui]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "j" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        const s = useCopilot.getState();
        s.setOpen(!s.open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useAssistantInstructions(`The user is on ${pathname}.${describe(pathname)}`);
  return null;
}

function describe(path: string) {
  const student = path.match(/^\/students\/(\d+)/);
  if (student) return ` They are looking at student id ${student[1]}: "this student" means id ${student[1]}.`;
  const cls = path.match(/^\/classes\/(\d+)/);
  if (cls) return ` They are looking at class id ${cls[1]}: "this class" means id ${cls[1]}.`;
  if (path.startsWith("/students")) return " They are looking at the students table; highlightStudents will light up rows there.";
  if (path === "/reports") return " They are on the reports page.";
  return "";
}
