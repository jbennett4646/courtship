import { useRouter } from "next/router";
import { OwnerPage } from "@/components/OwnerPage";

// Pages still being worked out. Only the owner can open them.
export default function Draft() {
  const { name } = useRouter().query;
  return <OwnerPage name={typeof name === "string" ? name : ""} />;
}
