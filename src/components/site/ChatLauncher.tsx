import { lazy, Suspense, useState } from "react";
import { MessagesSquare } from "lucide-react";
import { cn } from "@/lib/utils";

const ChatBot = lazy(() => import("@/components/site/ChatBot"));

/** The chat itself is only downloaded when someone opens it. */
export function ChatLauncher({ raised }: Readonly<{ raised: boolean }>) {
  const [open, setOpen] = useState(false);
  if (open) {
    return (
      <Suspense fallback={null}>
        <ChatBot onClose={() => setOpen(false)} />
      </Suspense>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Chat to book"
      className={cn("fixed right-4 z-50 flex h-14 items-center gap-2 rounded-full bg-primary px-[1.1rem] font-semibold text-primary-foreground shadow-lg hover:bg-primary/90 md:bottom-5", raised ? "bottom-20" : "bottom-4")}
    >
      <MessagesSquare className="h-5 w-5" aria-hidden /> <span className="hidden sm:inline">Chat to book</span>
    </button>
  );
}
