import { useRouter } from "next/router";
import { MessagesView } from "@/components/messages/MessagesView";

export default function ConversationPage() {
  const { userId } = useRouter().query;
  // The id is missing on the very first render, before the router is ready.
  if (typeof userId !== "string") return null;
  return <MessagesView recipientId={userId} />;
}
